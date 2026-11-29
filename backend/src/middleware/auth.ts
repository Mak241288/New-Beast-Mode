import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import prisma from '../services/db';
import { logger } from '../services/logger';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    logger.error('[Auth Middleware] FATAL: JWT_SECRET environment variable is not configured!');
    throw new Error('JWT_SECRET environment variable is not configured');
  } else {
    logger.warn('[Auth Middleware] WARNING: JWT_SECRET not set, falling back to local dev secret.');
  }
}
const EFFECTIVE_JWT_SECRET = JWT_SECRET || 'beastmode_dev_secret_only';
const SUPABASE_JWT_SECRET = process.env.SUPABASE_JWT_SECRET;

export interface DecodedJwtPayload {
  id?: number | string;
  sub?: string;
  email?: string;
  exp?: number;
  iss?: string;
  user_metadata?: {
    email?: string;
    user_name?: string;
    full_name?: string;
    name?: string;
  };
}

interface JwkEntry extends crypto.JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

const JWKS_TTL_MS = 60 * 60 * 1000; // 1 hour
const JWKS_RETRY_COOLDOWN_MS = 30 * 1000; // 30s anti-stampede for unknown kid

let cachedJwksKeys = new Map<string, crypto.KeyObject>();
let cachedJwksAllKeys: crypto.KeyObject[] = [];
let cachedJwksFetchedAt = 0;
let lastJwksUnknownKidRefreshAt = 0;

/**
 * Resolves the trusted server-side Supabase JWKS endpoint without trusting user token claims.
 * Priority: SUPABASE_JWKS_URL -> SUPABASE_URL -> Supabase project ref extracted from DATABASE_URL.
 */
export function resolveSupabaseJwksUrl(env: NodeJS.ProcessEnv = process.env): string | null {
  const explicitJwks = (env.SUPABASE_JWKS_URL || '').trim();
  if (explicitJwks) return explicitJwks;

  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  if (supabaseUrl && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl)) {
    return `${supabaseUrl}/auth/v1/.well-known/jwks.json`;
  }

  const dbUrl = (env.DATABASE_URL || '').trim();
  if (dbUrl) {
    // Pooler connection string: postgresql://postgres.<projectRef>:...@...pooler.supabase.com
    const poolerMatch = dbUrl.match(/postgres\.([a-z0-9]{10,40})(?=[:@])/i);
    if (poolerMatch?.[1]) {
      return `https://${poolerMatch[1]}.supabase.co/auth/v1/.well-known/jwks.json`;
    }
    // Direct connection string: db.<projectRef>.supabase.co
    const directMatch = dbUrl.match(/db\.([a-z0-9]{10,40})\.supabase\.co/i);
    if (directMatch?.[1]) {
      return `https://${directMatch[1]}.supabase.co/auth/v1/.well-known/jwks.json`;
    }
  }

  return null;
}

export function buildKeyMapFromJwks(keys: JwkEntry[]): {
  byKid: Map<string, crypto.KeyObject>;
  all: crypto.KeyObject[];
} {
  const byKid = new Map<string, crypto.KeyObject>();
  const all: crypto.KeyObject[] = [];

  for (const jwk of keys) {
    if (!jwk || typeof jwk !== 'object') continue;
    try {
      const keyObj = crypto.createPublicKey({ key: jwk, format: 'jwk' });
      all.push(keyObj);
      if (jwk.kid) {
        byKid.set(jwk.kid, keyObj);
      }
    } catch (err) {
      logger.warn('[Auth Middleware] Failed to parse JWK entry:', err);
    }
  }

  return { byKid, all };
}

async function fetchSupabaseJwks(jwksUrl: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(jwksUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));

    if (!res.ok) {
      logger.warn(`[Auth Middleware] JWKS fetch failed with HTTP ${res.status}`);
      return false;
    }

    const body = (await res.json()) as { keys?: JwkEntry[] };
    if (!Array.isArray(body?.keys) || body.keys.length === 0) {
      logger.warn('[Auth Middleware] JWKS response contained no keys');
      return false;
    }

    const parsed = buildKeyMapFromJwks(body.keys);
    cachedJwksKeys = parsed.byKid;
    cachedJwksAllKeys = parsed.all;
    cachedJwksFetchedAt = Date.now();
    return parsed.all.length > 0;
  } catch (err) {
    logger.warn('[Auth Middleware] JWKS fetch error:', err);
    return false;
  }
}

const ASYMMETRIC_ALGS = new Set<jwt.Algorithm>(['ES256', 'ES384', 'ES512', 'RS256', 'RS384', 'RS512']);
const SYMMETRIC_ALGS = new Set<jwt.Algorithm>(['HS256', 'HS384', 'HS512']);

/**
 * Verifies a Supabase-issued JWT supporting BOTH modern Asymmetric ECC/RSA JWKS (ES256/RS256)
 * and legacy Symmetric HMAC (HS256) using SUPABASE_JWT_SECRET.
 */
export async function verifySupabaseJwt(
  token: string,
  overrideKeys?: { byKid: Map<string, crypto.KeyObject>; all: crypto.KeyObject[] }
): Promise<DecodedJwtPayload | null> {
  const decodedComplete = jwt.decode(token, { complete: true }) as {
    header?: { alg?: string; kid?: string };
  } | null;

  const alg = decodedComplete?.header?.alg as jwt.Algorithm | undefined;
  const kid = decodedComplete?.header?.kid;

  // Path A: Asymmetric ES256/RS256 verification via Supabase JWKS
  if (alg && ASYMMETRIC_ALGS.has(alg)) {
    let byKid = overrideKeys?.byKid ?? cachedJwksKeys;
    let allKeys = overrideKeys?.all ?? cachedJwksAllKeys;

    if (!overrideKeys) {
      const jwksUrl = resolveSupabaseJwksUrl();
      if (jwksUrl) {
        const now = Date.now();
        const isExpired = now - cachedJwksFetchedAt > JWKS_TTL_MS || allKeys.length === 0;
        const isUnknownKid = Boolean(kid && !byKid.has(kid) && now - lastJwksUnknownKidRefreshAt > JWKS_RETRY_COOLDOWN_MS);
        if (isExpired || isUnknownKid) {
          if (isUnknownKid) lastJwksUnknownKidRefreshAt = now;
          await fetchSupabaseJwks(jwksUrl);
          byKid = cachedJwksKeys;
          allKeys = cachedJwksAllKeys;
        }
      }
    }

    const candidates: crypto.KeyObject[] = [];
    if (kid && byKid.has(kid)) {
      candidates.push(byKid.get(kid)!);
    } else {
      candidates.push(...allKeys);
    }

    for (const keyObj of candidates) {
      try {
        const verified = jwt.verify(token, keyObj, { algorithms: [alg] });
        if (typeof verified === 'object' && verified !== null) {
          return verified as DecodedJwtPayload;
        }
      } catch {
        // Try next candidate key if multiple exist during rotation
      }
    }
    return null;
  }

  // Path B: Legacy Symmetric HS256/HS384/HS512 verification via SUPABASE_JWT_SECRET
  if (SUPABASE_JWT_SECRET && (!alg || SYMMETRIC_ALGS.has(alg))) {
    try {
      const verified = jwt.verify(token, SUPABASE_JWT_SECRET, { algorithms: ['HS256', 'HS384', 'HS512'] });
      return typeof verified === 'object' && verified !== null ? (verified as DecodedJwtPayload) : null;
    } catch {
      return null;
    }
  }

  return null;
}

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    authUid?: string;
  };
}

export const protect = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  let token: string | undefined;

  // 1. Check for token in Authorization header or Cookies
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1]?.trim();
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  } else if (req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;\s*)token=([^;]*)/);
    if (match) {
      token = match[1]?.trim();
    }
  }

  if (!token) {
    res.status(401).json({ error: 'غير مصرح بالدخول، يرجى تسجيل الدخول أولاً' });
    return;
  }

  try {
    let resolvedUser: { id: number; email: string; authUid?: string } | null = null;

    // 2. Cryptographically verify signature with local JWT_SECRET using explicit algorithm
    try {
      const decoded = jwt.verify(token, EFFECTIVE_JWT_SECRET, { algorithms: ['HS256'] }) as DecodedJwtPayload;
      if (decoded && (decoded.id || decoded.email)) {
        if (typeof decoded.id === 'number') {
          const dbUser = await prisma.user.findUnique({ where: { id: decoded.id } });
          if (dbUser) {
            resolvedUser = { id: dbUser.id, email: dbUser.email };
          }
        } else if (decoded.email) {
          const cleanEmail = String(decoded.email).toLowerCase().trim();
          let dbUser = await prisma.user.findUnique({ where: { email: cleanEmail } });
          if (!dbUser) {
            try {
              dbUser = await prisma.user.create({
                data: {
                  email: cleanEmail,
                  name: cleanEmail.split('@')[0] || 'Beast Athlete',
                  password: '***',
                  onboardingCompleted: false,
                },
              });
            } catch {
              dbUser = await prisma.user.findUnique({ where: { email: cleanEmail } });
            }
          }
          if (dbUser) {
            resolvedUser = { id: dbUser.id, email: dbUser.email };
          }
        }
      }
    } catch {
      // Not signed with local JWT secret, proceed to Supabase signature verification
    }

    // 3. Cryptographically verify Supabase JWT (supports both Asymmetric ES256/RS256 JWKS & legacy HS256)
    if (!resolvedUser) {
      const decodedPayload = await verifySupabaseJwt(token);

      if (decodedPayload && typeof decodedPayload === 'object') {
        if (decodedPayload.exp && decodedPayload.exp * 1000 < Date.now()) {
          res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً' });
          return;
        }

        const email = (
          decodedPayload.email ||
          decodedPayload.user_metadata?.email ||
          decodedPayload.user_metadata?.user_name
        )?.toLowerCase()?.trim();

        if (email) {
          let dbUser = await prisma.user.findUnique({ where: { email } });
          if (!dbUser) {
            const rawName =
              decodedPayload.user_metadata?.full_name ||
              decodedPayload.user_metadata?.name ||
              email.split('@')[0] ||
              'Beast Athlete';

            try {
              dbUser = await prisma.user.create({
                data: {
                  email,
                  name: rawName,
                  password: '***',
                  onboardingCompleted: false,
                },
              });
            } catch {
              // Handle concurrent first-request race condition gracefully
              dbUser = await prisma.user.findUnique({ where: { email } });
            }
          }
          if (dbUser) {
            const sub = typeof decodedPayload.sub === 'string' && /^[0-9a-f-]{36}$/i.test(decodedPayload.sub)
              ? decodedPayload.sub
              : undefined;
            resolvedUser = { id: dbUser.id, email: dbUser.email, ...(sub ? { authUid: sub } : {}) };
          }
        }
      }
    }

    if (!resolvedUser) {
      res.status(401).json({ error: 'رمز الدخول غير صالح أو تعذر التحقق من هوية المستخدم' });
      return;
    }

    req.user = resolvedUser;
    next();
  } catch (error) {
    logger.warn('[Auth Middleware] Verification error:', error);
    res.status(401).json({ error: 'رمز الدخول غير صالح أو انتهت صلاحيته' });
  }
};
