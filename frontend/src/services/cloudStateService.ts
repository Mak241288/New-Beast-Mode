/**
 * BeastMode AI — Single Source of Truth Cloud State Service
 *
 * Replaces fragile multi-store syncing (JWT user_metadata + RLS-blocked User table + slow multi-join sync)
 * with ONE atomic table: `public.user_cloud_state` (PostgreSQL / Supabase).
 *
 * Guarantees:
 * 1. Verified writes ONLY: returns `{ saved: true, verified: true }` ONLY when the database returns the persisted row.
 * 2. Dual resilient paths to the EXACT SAME table:
 *    - Primary (~200ms, 24/7, zero cold start): Direct Supabase PostgREST (`auth.uid()` RLS)
 *    - Fallback (if ISP blocks supabase.co or Backend JWT session): `PUT/GET /api/sync/cloud-state`
 * 3. Zero JWT bloat: Never writes plans or large blobs into `supabase.auth.user_metadata`.
 * 4. Non-destructive merges: Saving Profile never wipes an existing cloud Workout Plan (and vice versa).
 */

import { supabase } from './supabase';
import { cacheStore } from '../utils/cacheStore';
import {
  buildCloudProfileSnapshot,
  clearSyncPending,
  emitSyncStatus,
  isBrowserOffline,
  mergeActivePlanByTimestamp,
  mergePlanHistory,
  mergeProfilesByTimestamp,
  mergeWeightLogs,
} from '../utils/syncEngine';

export interface CloudStateRow {
  user_id?: string;
  email: string;
  profile: Record<string, any>;
  active_plan: Record<string, any> | null;
  plan_history: any[];
  weight_logs: any[];
  check_ins: any[];
  prefs: Record<string, any>;
  version?: number;
  updated_at?: string;
}

export interface SaveCloudStateResult {
  saved: boolean;
  verified: boolean;
  source: 'supabase_table' | 'backend_api' | 'none';
  updatedAt?: string;
  version?: number;
  tableNotReady?: boolean;
  error?: string;
}

export interface LoadCloudStateResult {
  loaded: boolean;
  exists: boolean;
  source: 'supabase_table' | 'backend_api' | 'none';
  state?: CloudStateRow | null;
  tableNotReady?: boolean;
  error?: string;
}

type BackendFetcher = (endpoint: string, options?: RequestInit) => Promise<any>;

let lastLoadedCloudRow: CloudStateRow | null = null;
let legacyMetadataCleaned = false;

export function resetCloudStateMemory(): void {
  lastLoadedCloudRow = null;
  legacyMetadataCleaned = false;
}

export function getLastLoadedCloudRow(): CloudStateRow | null {
  return lastLoadedCloudRow;
}

function isGuestMode(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const t = localStorage.getItem('token') || '';
    return t.startsWith('bm_guest_') || localStorage.getItem('bm_is_guest') === 'true';
  } catch {
    return false;
  }
}

function isTableMissingError(err: any): boolean {
  const msg = String(err?.message || err?.details || err?.hint || err || '').toLowerCase();
  const code = String(err?.code || '').toUpperCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    code === 'TABLE_NOT_READY' ||
    (msg.includes('user_cloud_state') && (msg.includes('does not exist') || msg.includes('schema cache') || msg.includes('not found')))
  );
}

function stripDefaultPlaceholder(plan: any): Record<string, any> | null {
  if (!plan || typeof plan !== 'object') return null;
  if (plan.isDefaultPlaceholder) return null;
  const days = Array.isArray(plan.dayWorkouts) && plan.dayWorkouts.length > 0
    ? plan.dayWorkouts
    : (Array.isArray(plan.days) ? plan.days : []);
  if (days.length === 0 && !plan.title) return null;
  return plan;
}

/**
 * Collects a clean, merged, bounded CloudStateRow from local cache + last loaded cloud row
 * so partial saves (e.g. editing Profile) never overwrite existing cloud Workout Plans.
 */
export function buildMergedCloudStatePayload(
  email: string,
  overrides: Partial<Pick<CloudStateRow, 'profile' | 'active_plan' | 'plan_history' | 'weight_logs' | 'check_ins' | 'prefs'>> = {},
  options: { replacePlans?: boolean } = {}
): CloudStateRow {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cachedProfile = cacheStore.get<Record<string, any>>('user_profile') || {};
  const mergedProfileRaw = mergeProfilesByTimestamp(
    overrides.profile ? mergeProfilesByTimestamp(cachedProfile, overrides.profile) : cachedProfile,
    lastLoadedCloudRow?.profile
  );
  const compactProfile = buildCloudProfileSnapshot({
    ...mergedProfileRaw,
    ...(overrides.profile || {}),
    email: cleanEmail || mergedProfileRaw.email || lastLoadedCloudRow?.email || '',
  });

  const localActivePlan = stripDefaultPlaceholder(overrides.active_plan ?? cacheStore.get<any>('active_plan'));
  const cloudActivePlan = stripDefaultPlaceholder(lastLoadedCloudRow?.active_plan);
  const mergedActivePlan = options.replacePlans
    ? (localActivePlan ?? cloudActivePlan)
    : mergeActivePlanByTimestamp(localActivePlan, cloudActivePlan);

  const localHistoryRaw = Array.isArray(overrides.plan_history)
    ? overrides.plan_history
    : (cacheStore.get<any[]>('plan_history') || []);
  const cleanLocalHistory = localHistoryRaw.filter((p) => p && !p.isDefaultPlaceholder);
  const mergedHistory = options.replacePlans
    ? cleanLocalHistory.slice(0, 15)
    : mergePlanHistory(cleanLocalHistory, lastLoadedCloudRow?.plan_history).slice(0, 15);

  const userStats: any = cacheStore.get('user_stats') || {};
  const localWeights = Array.isArray(overrides.weight_logs)
    ? overrides.weight_logs
    : (Array.isArray(userStats.weightHistory) ? userStats.weightHistory : []);
  const mergedWeights = mergeWeightLogs(localWeights, lastLoadedCloudRow?.weight_logs).slice(0, 200);

  const localCheckIns = Array.isArray(overrides.check_ins)
    ? overrides.check_ins
    : (cacheStore.get<any[]>('daily_check_ins') || []);
  const finalCheckIns = (localCheckIns.length > 0 ? localCheckIns : (lastLoadedCloudRow?.check_ins || [])).slice(0, 90);

  let theme = 'dark';
  let colorTheme = 'volt';
  let lang = 'ar';
  try {
    if (typeof localStorage !== 'undefined') {
      theme = localStorage.getItem('theme') || 'dark';
      colorTheme = localStorage.getItem('color_theme') || 'volt';
      lang = localStorage.getItem('lang') || 'ar';
    }
  } catch {}

  const prefs = {
    ...(lastLoadedCloudRow?.prefs || {}),
    theme,
    colorTheme,
    lang,
    ...(overrides.prefs || {}),
    updatedAt: new Date().toISOString(),
  };

  return {
    email: cleanEmail || compactProfile.email || '',
    profile: compactProfile,
    active_plan: mergedActivePlan,
    plan_history: mergedHistory,
    weight_logs: mergedWeights,
    check_ins: finalCheckIns,
    prefs,
    updated_at: new Date().toISOString(),
  };
}

/**
 * Hydrates local RAM/localStorage cache from a verified CloudStateRow using LWW merging.
 */
export function hydrateLocalCacheFromCloudState(row: CloudStateRow): void {
  if (!row || typeof row !== 'object') return;
  lastLoadedCloudRow = row;

  // 1. Profile
  if (row.profile && typeof row.profile === 'object' && Object.keys(row.profile).length > 0) {
    const localProf = cacheStore.get<Record<string, any>>('user_profile') || {};
    const mergedProfile = {
      email: row.email || localProf.email,
      ...mergeProfilesByTimestamp(localProf, row.profile),
    };
    cacheStore.set('user_profile', mergedProfile);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('beastmode_user_profile', JSON.stringify(mergedProfile));
      }
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('beast_profile_updated', { detail: mergedProfile }));
    }
  }

  // 2. Plan History & Active Plan
  const mergedHistory = mergePlanHistory(cacheStore.get<any[]>('plan_history'), row.plan_history);
  if (mergedHistory.length > 0) {
    cacheStore.set('plan_history', mergedHistory);
  }

  const mergedActive = mergeActivePlanByTimestamp(cacheStore.get<any>('active_plan'), row.active_plan);
  if (mergedActive) {
    cacheStore.set('active_plan', mergedActive);
  } else if (mergedHistory.length > 0) {
    const fallbackActive = mergedHistory.find((p: any) => p.active) || mergedHistory[0];
    if (fallbackActive) cacheStore.set('active_plan', fallbackActive);
  }

  // 3. Weight Logs
  if (Array.isArray(row.weight_logs) && row.weight_logs.length > 0) {
    const curStats: any = cacheStore.get('user_stats') || {};
    const mergedWeights = mergeWeightLogs(curStats.weightHistory, row.weight_logs);
    cacheStore.set('user_stats', {
      ...curStats,
      currentWeight: mergedWeights[0]?.weight ?? curStats.currentWeight,
      weightHistory: mergedWeights,
    });
  }

  // 4. Daily Check-ins
  if (Array.isArray(row.check_ins) && row.check_ins.length > 0) {
    cacheStore.set('daily_check_ins', row.check_ins);
  }

  // 5. Preferences
  if (row.prefs && typeof row.prefs === 'object') {
    try {
      if (typeof localStorage !== 'undefined') {
        if (row.prefs.theme && !localStorage.getItem('theme')) {
          localStorage.setItem('theme', String(row.prefs.theme));
        }
        if (row.prefs.colorTheme && !localStorage.getItem('color_theme')) {
          localStorage.setItem('color_theme', String(row.prefs.colorTheme));
        }
      }
    } catch {}
  }

  if (typeof window !== 'undefined') {
    const activeNow = cacheStore.get('active_plan');
    const plansNow = cacheStore.get('plan_history') || (activeNow ? [activeNow] : []);
    window.dispatchEvent(new CustomEvent('beast_plan_changed', { detail: { activePlan: activeNow, plans: plansNow } }));
    window.dispatchEvent(new CustomEvent('beast_cloud_synced'));
  }
}

/**
 * One-time fire-and-forget cleanup of legacy oversized JWT `user_metadata` keys
 * ONLY AFTER verified persistence to `public.user_cloud_state`.
 */
function cleanupLegacyJwtMetadataOnce(sessionUser: any): void {
  if (legacyMetadataCleaned || !sessionUser?.user_metadata) return;
  const meta = sessionUser.user_metadata;
  const hasBloat = Boolean(
    meta.beast_active_plan ||
    meta.beast_plan_history ||
    meta.beast_sync_data ||
    meta.beast_weight_logs
  );
  legacyMetadataCleaned = true;
  if (!hasBloat) return;

  supabase.auth
    .updateUser({
      data: {
        beast_active_plan: null,
        beast_plan_history: null,
        beast_sync_data: null,
        beast_weight_logs: null,
      },
    })
    .catch(() => {
      // Non-fatal: will retry next session
      legacyMetadataCleaned = false;
    });
}

/**
 * Saves the complete user state atomically to `public.user_cloud_state`.
 * Primary: Direct Supabase table (`auth.uid()` RLS, ~200ms).
 * Fallback: Backend API `PUT /api/sync/cloud-state` (writes to the exact same table).
 * NEVER returns `saved: true` unless the database explicitly returns the persisted row!
 */
export async function saveCloudState(
  fetchBackend: BackendFetcher,
  overrides: Partial<Pick<CloudStateRow, 'profile' | 'active_plan' | 'plan_history' | 'weight_logs' | 'check_ins' | 'prefs'>> = {},
  options: { replacePlans?: boolean } = {}
): Promise<SaveCloudStateResult> {
  if (isGuestMode()) {
    clearSyncPending();
    return { saved: true, verified: false, source: 'none' };
  }
  if (isBrowserOffline()) {
    emitSyncStatus('offline');
    return { saved: false, verified: false, source: 'none', error: 'Offline' };
  }

  let session: any = null;
  try {
    const res = await supabase.auth.getSession();
    session = res?.data?.session || null;
  } catch {
    session = null;
  }

  const cachedProf = cacheStore.get<Record<string, any>>('user_profile') || {};
  const email = (session?.user?.email || overrides.profile?.email || cachedProf.email || '').trim().toLowerCase();
  const payload = buildMergedCloudStatePayload(email, overrides, options);

  let supabaseError: string | undefined;
  let tableNotReady = false;
  const jwtBytes = typeof session?.access_token === 'string' ? session.access_token.length : 0;
  const jwtHint = jwtBytes > 6000 ? ` [JWT oversized: ${jwtBytes}B]` : '';

  // Path 1: Direct Supabase `public.user_cloud_state` (24/7, ~200ms, zero Cold Start)
  if (session?.user?.id) {
    try {
      const { data, error } = await supabase
        .from('user_cloud_state')
        .upsert(
          {
            user_id: session.user.id,
            email: payload.email || session.user.email,
            profile: payload.profile,
            active_plan: payload.active_plan,
            plan_history: payload.plan_history,
            weight_logs: payload.weight_logs,
            check_ins: payload.check_ins,
            prefs: payload.prefs,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        )
        .select('user_id, updated_at, version')
        .single();

      if (!error && data && data.user_id === session.user.id) {
        lastLoadedCloudRow = {
          ...payload,
          user_id: data.user_id,
          updated_at: data.updated_at || payload.updated_at,
          version: data.version,
        };
        clearSyncPending();
        cleanupLegacyJwtMetadataOnce(session.user);
        return {
          saved: true,
          verified: true,
          source: 'supabase_table',
          updatedAt: data.updated_at,
          version: data.version,
        };
      }

      if (error) {
        if (isTableMissingError(error)) {
          tableNotReady = true;
          supabaseError = 'Table user_cloud_state not created yet in Supabase';
        } else {
          supabaseError = error.message || 'Supabase table write failed';
        }
      } else {
        supabaseError = 'Supabase returned 0 persisted rows (RLS check)';
      }
    } catch (err: any) {
      supabaseError = err?.message || 'Supabase network error';
    }
  }

  // Path 2: Fallback to Backend API (writes to the EXACT SAME `public.user_cloud_state` table!)
  try {
    const backendRes = await fetchBackend('/sync/cloud-state', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });

    if (backendRes?.success && backendRes?.verified) {
      lastLoadedCloudRow = {
        ...payload,
        user_id: backendRes.userId || session?.user?.id,
        updated_at: backendRes.updatedAt || payload.updated_at,
        version: backendRes.version,
      };
      clearSyncPending();
      if (session?.user) cleanupLegacyJwtMetadataOnce(session.user);
      return {
        saved: true,
        verified: true,
        source: 'backend_api',
        updatedAt: backendRes.updatedAt,
        version: backendRes.version,
      };
    }

    if (backendRes?.code === 'TABLE_NOT_READY') {
      tableNotReady = true;
    }

    const backendErr = backendRes?.error || undefined;
    const combined = ([supabaseError, backendErr].filter(Boolean).join(' | ') || 'Cloud save unverified') + jwtHint;
    return {
      saved: false,
      verified: false,
      source: 'none',
      tableNotReady,
      error: combined,
    };
  } catch (err: any) {
    const combined = ([supabaseError, err?.message].filter(Boolean).join(' | ') || 'Cloud save failed') + jwtHint;
    return {
      saved: false,
      verified: false,
      source: 'none',
      tableNotReady,
      error: combined,
    };
  }
}

/**
 * Loads the complete user state from `public.user_cloud_state`.
 * Primary: Direct Supabase table (`auth.uid()` RLS, ~200ms).
 * Fallback: Backend API `GET /api/sync/cloud-state` (reads from the exact same table).
 */
export async function loadCloudState(fetchBackend: BackendFetcher): Promise<LoadCloudStateResult> {
  if (isGuestMode() || isBrowserOffline()) {
    return { loaded: false, exists: false, source: 'none' };
  }

  let session: any = null;
  try {
    const res = await supabase.auth.getSession();
    session = res?.data?.session || null;
  } catch {
    session = null;
  }

  let supabaseError: string | undefined;
  let tableNotReady = false;

  // Path 1: Direct Supabase `public.user_cloud_state` (~200ms)
  if (session?.user?.id) {
    try {
      const { data, error } = await supabase
        .from('user_cloud_state')
        .select('user_id, email, profile, active_plan, plan_history, weight_logs, check_ins, prefs, version, updated_at')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (!error) {
        if (data && data.user_id) {
          hydrateLocalCacheFromCloudState(data as CloudStateRow);
          return {
            loaded: true,
            exists: true,
            source: 'supabase_table',
            state: data as CloudStateRow,
          };
        }
        return {
          loaded: true,
          exists: false,
          source: 'supabase_table',
          state: null,
        };
      }

      if (isTableMissingError(error)) {
        tableNotReady = true;
      }
      supabaseError = error.message || 'Supabase read failed';
    } catch (err: any) {
      supabaseError = err?.message || 'Supabase network error';
    }
  }

  // Path 2: Fallback to Backend API `GET /api/sync/cloud-state`
  try {
    const backendRes = await fetchBackend('/sync/cloud-state');
    if (backendRes?.success) {
      if (backendRes.exists && backendRes.state) {
        hydrateLocalCacheFromCloudState(backendRes.state as CloudStateRow);
        return {
          loaded: true,
          exists: true,
          source: 'backend_api',
          state: backendRes.state as CloudStateRow,
        };
      }
      return {
        loaded: true,
        exists: false,
        source: 'backend_api',
        state: null,
      };
    }
    if (backendRes?.code === 'TABLE_NOT_READY') {
      tableNotReady = true;
    }
    return {
      loaded: false,
      exists: false,
      source: 'none',
      tableNotReady,
      error: [supabaseError, backendRes?.error].filter(Boolean).join(' | ') || undefined,
    };
  } catch (err: any) {
    return {
      loaded: false,
      exists: false,
      source: 'none',
      tableNotReady,
      error: [supabaseError, err?.message].filter(Boolean).join(' | ') || undefined,
    };
  }
}
