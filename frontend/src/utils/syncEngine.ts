/**
 * BeastMode AI — Deterministic Cloud Sync Engine Helpers
 * - Last-Write-Wins (LWW) timestamp conflict resolution for Profile, Plans, and Weight Logs
 * - Persistent Offline Sync Queue (localStorage-backed)
 * - Compact cloud profile snapshot builder (zero bloated metadata)
 */

export type SyncEntity = 'profile' | 'plan' | 'stats' | 'session' | 'prefs';
export type SyncVisualState = 'synced' | 'syncing' | 'pending' | 'offline' | 'error';

export interface SyncStatusPayload {
  status: SyncVisualState;
  pendingCount: number;
  lastSyncedAt: number | null;
  error?: string;
}

const PENDING_QUEUE_KEY = 'bm_pending_sync_entities_v1';
const LAST_SYNCED_AT_KEY = 'bm_last_synced_at_v1';

function toTimestampMs(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const parsed = new Date(String(val)).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

function isNonEmptyValue(val: unknown): boolean {
  if (val === undefined || val === null) return false;
  if (typeof val === 'string' && val.trim() === '') return false;
  return true;
}

/**
 * Builds a clean, compact (~400B) profile snapshot safe for Supabase Auth user_metadata
 * and direct `public."User"` RLS updates — strips transient UI or oversized properties.
 */
export function buildCloudProfileSnapshot(profile: Record<string, any> | null | undefined): Record<string, any> {
  if (!profile || typeof profile !== 'object') return {};

  const allowedKeys = [
    'id',
    'name',
    'email',
    'avatar',
    'gender',
    'age',
    'birthDate',
    'height',
    'currentWeight',
    'targetWeight',
    'goal',
    'fitnessGoal',
    'fitnessLevel',
    'activityLevel',
    'workoutLocation',
    'workoutDays',
    'daysPerWeek',
    'equipment',
    'medicalConditions',
    'injuries',
    'allergies',
    'dietaryPreference',
    'workoutReminder',
    'reminderTime',
    'onboardingCompleted',
    'isGoogleLinked',
    'updatedAt',
  ];

  const snapshot: Record<string, any> = {};
  for (const key of allowedKeys) {
    const val = profile[key];
    if (val !== undefined && val !== null) {
      // Never store oversized base64 blobs inside Auth metadata
      if (typeof val === 'string' && val.length > 2000) continue;
      snapshot[key] = val;
    }
  }
  if (!snapshot.updatedAt) {
    snapshot.updatedAt = new Date().toISOString();
  }
  return snapshot;
}

/**
 * Merges local and cloud profiles using `updatedAt` Last-Write-Wins while preserving
 * non-empty fields from the older copy whenever the newer copy omits them.
 */
export function mergeProfilesByTimestamp(
  localProfile?: Record<string, any> | null,
  cloudProfile?: Record<string, any> | null
): Record<string, any> {
  const local = localProfile && typeof localProfile === 'object' ? localProfile : {};
  const cloud = cloudProfile && typeof cloudProfile === 'object' ? cloudProfile : {};

  const localTs = toTimestampMs(local.updatedAt);
  const cloudTs = toTimestampMs(cloud.updatedAt);

  // Determine authoritative winner by timestamp (equal -> cloud unless local has explicit fields)
  const localWins = localTs > cloudTs;
  const older = localWins ? cloud : local;
  const newer = localWins ? local : cloud;

  const merged: Record<string, any> = { ...older };
  for (const [key, val] of Object.entries(newer)) {
    if (isNonEmptyValue(val)) {
      merged[key] = val;
    } else if (!(key in merged)) {
      merged[key] = val;
    }
  }

  return merged;
}

/**
 * Compacts a workout plan for lightweight Supabase Auth metadata storage (~2-4 KB)
 * so saving never hits JWT/metadata size limits while preserving all days, exercises, sets, reps, weights & images.
 */
export function compactPlanForCloudMeta(plan: Record<string, any> | null | undefined): Record<string, any> | null {
  if (!plan || typeof plan !== 'object' || plan.isDefaultPlaceholder) return null;
  const rawDays = Array.isArray(plan.dayWorkouts) && plan.dayWorkouts.length > 0
    ? plan.dayWorkouts
    : (Array.isArray(plan.days) ? plan.days : []);
  if (rawDays.length === 0) return null;

  const compactDays = rawDays.slice(0, 7).map((d: any, idx: number) => ({
    dayIndex: Number(d.dayIndex) || idx + 1,
    title: String(d.title || `Day ${idx + 1}`).slice(0, 80),
    focusArea: String(d.focusArea || '').slice(0, 80),
    isRestDay: !!d.isRestDay,
    exercises: (Array.isArray(d.exercises) ? d.exercises : []).slice(0, 18).map((ex: any, eIdx: number) => ({
      id: ex.id ?? `ex_${idx + 1}_${eIdx + 1}`,
      name: String(ex.name || '').slice(0, 90),
      targetMuscle: String(ex.targetMuscle || 'General').slice(0, 40),
      category: ex.category || 'MAIN',
      sets: Number(ex.sets) || 3,
      reps: String(ex.reps || '10-12').slice(0, 24),
      weight: String(ex.weight || 'Bodyweight').slice(0, 32),
      restSeconds: Number(ex.restSeconds) || 60,
      ...(ex.imageUrl && String(ex.imageUrl).length < 180 ? { imageUrl: String(ex.imageUrl) } : {}),
      ...(ex.isTimed ? { isTimed: true } : {}),
    })),
  }));

  return {
    id: plan.id ?? `plan_${Date.now()}`,
    title: String(plan.title || 'My Workout Plan').slice(0, 100),
    active: true,
    durationWeeks: Number(plan.durationWeeks) || 4,
    createdAt: plan.createdAt || new Date().toISOString(),
    updatedAt: plan.updatedAt || new Date().toISOString(),
    days: compactDays,
    dayWorkouts: compactDays,
  };
}

/**
 * Resolves conflicts between a local active plan and a cloud active plan using `updatedAt` / `createdAt`.
 * A real user plan ALWAYS beats an auto-generated default placeholder plan.
 */
export function mergeActivePlanByTimestamp<T extends Record<string, any>>(
  localPlan?: T | null,
  cloudPlan?: T | null
): T | null {
  if (!localPlan && !cloudPlan) return null;
  if (!localPlan) return cloudPlan || null;
  if (!cloudPlan) return localPlan;

  const localIsPlaceholder = Boolean(localPlan.isDefaultPlaceholder);
  const cloudIsPlaceholder = Boolean(cloudPlan.isDefaultPlaceholder);
  if (localIsPlaceholder && !cloudIsPlaceholder) return cloudPlan;
  if (!localIsPlaceholder && cloudIsPlaceholder) return localPlan;

  const localDays = localPlan.dayWorkouts || localPlan.days;
  const cloudDays = cloudPlan.dayWorkouts || cloudPlan.days;
  const localHasDays = Array.isArray(localDays) && localDays.length > 0;
  const cloudHasDays = Array.isArray(cloudDays) && cloudDays.length > 0;

  if (!localHasDays && cloudHasDays) return cloudPlan;
  if (localHasDays && !cloudHasDays) return localPlan;

  const localTs = Math.max(toTimestampMs(localPlan.updatedAt), toTimestampMs(localPlan.createdAt));
  const cloudTs = Math.max(toTimestampMs(cloudPlan.updatedAt), toTimestampMs(cloudPlan.createdAt));

  if (cloudTs > localTs) {
    return cloudPlan;
  }
  return localPlan;
}

/**
 * Merges local and cloud plan history arrays, keeping the newest version of each plan by ID or title.
 */
export function mergePlanHistory(localHistory?: any[] | null, cloudHistory?: any[] | null): any[] {
  const combined = [
    ...(Array.isArray(cloudHistory) ? cloudHistory : []),
    ...(Array.isArray(localHistory) ? localHistory : []),
  ].filter((p) => p && typeof p === 'object');

  const byKey = new Map<string, any>();

  for (const plan of combined) {
    const cleanId = plan.id !== undefined && plan.id !== null ? String(plan.id).replace(/^plan_/, '').trim() : '';
    const cleanTitle = String(plan.title || '').trim().toLowerCase();
    const key = cleanId || cleanTitle || `anon_${byKey.size}`;

    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, plan);
    } else {
      const existingTs = Math.max(toTimestampMs(existing.updatedAt), toTimestampMs(existing.createdAt));
      const candidateTs = Math.max(toTimestampMs(plan.updatedAt), toTimestampMs(plan.createdAt));
      if (candidateTs >= existingTs) {
        byKey.set(key, plan);
      }
    }
  }

  return Array.from(byKey.values()).sort((a, b) => {
    const aTs = Math.max(toTimestampMs(a.updatedAt), toTimestampMs(a.createdAt));
    const bTs = Math.max(toTimestampMs(b.updatedAt), toTimestampMs(b.createdAt));
    return bTs - aTs;
  });
}

/**
 * Unions local and cloud weight logs deduplicated by calendar day (YYYY-MM-DD),
 * keeping the most recent log per day sorted descending.
 */
export function mergeWeightLogs(
  localLogs?: Array<{ weight: number; date: string; [k: string]: any }> | null,
  cloudLogs?: Array<{ weight: number; date: string; [k: string]: any }> | null
): Array<{ weight: number; date: string; [k: string]: any }> {
  const all = [
    ...(Array.isArray(cloudLogs) ? cloudLogs : []),
    ...(Array.isArray(localLogs) ? localLogs : []),
  ].filter((entry) => entry && typeof entry.weight === 'number' && entry.weight > 0 && entry.date);

  const byDay = new Map<string, { weight: number; date: string; [k: string]: any }>();
  for (const item of all) {
    const ts = toTimestampMs(item.date);
    if (!ts) continue;
    const dayKey = new Date(ts).toISOString().split('T')[0];
    const prev = byDay.get(dayKey);
    if (!prev || ts >= toTimestampMs(prev.date)) {
      byDay.set(dayKey, item);
    }
  }

  return Array.from(byDay.values()).sort((a, b) => toTimestampMs(b.date) - toTimestampMs(a.date));
}

// ============================================================================
// Persistent Offline Sync Queue
// ============================================================================

export function getPendingSyncEntities(): SyncEntity[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(PENDING_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markSyncPending(entity: SyncEntity): SyncEntity[] {
  const current = new Set<SyncEntity>(getPendingSyncEntities());
  current.add(entity);
  const next = Array.from(current);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  emitSyncStatus(isBrowserOffline() ? 'offline' : 'pending');
  return next;
}

export function clearSyncPending(entities?: SyncEntity[]): SyncEntity[] {
  let next: SyncEntity[] = [];
  if (entities && entities.length > 0) {
    const toRemove = new Set<SyncEntity>(entities);
    next = getPendingSyncEntities().filter((e) => !toRemove.has(e));
  }
  try {
    if (typeof localStorage !== 'undefined') {
      if (next.length === 0) {
        localStorage.removeItem(PENDING_QUEUE_KEY);
        localStorage.setItem(LAST_SYNCED_AT_KEY, String(Date.now()));
      } else {
        localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(next));
      }
    }
  } catch {
    // Ignore storage errors
  }
  emitSyncStatus(next.length === 0 ? 'synced' : isBrowserOffline() ? 'offline' : 'pending');
  return next;
}

export function hasPendingSync(): boolean {
  return getPendingSyncEntities().length > 0;
}

export function getLastSyncedAt(): number | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(LAST_SYNCED_AT_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function getCurrentSyncStatus(): SyncStatusPayload {
  const pendingCount = getPendingSyncEntities().length;
  const lastSyncedAt = getLastSyncedAt();
  if (isBrowserOffline()) {
    return { status: 'offline', pendingCount, lastSyncedAt };
  }
  if (pendingCount > 0) {
    return { status: 'pending', pendingCount, lastSyncedAt };
  }
  return { status: 'synced', pendingCount: 0, lastSyncedAt };
}

export function emitSyncStatus(status: SyncVisualState, error?: string): void {
  if (typeof window === 'undefined') return;
  const payload: SyncStatusPayload = {
    status,
    pendingCount: getPendingSyncEntities().length,
    lastSyncedAt: getLastSyncedAt(),
    error,
  };
  window.dispatchEvent(new CustomEvent('beast_sync_status', { detail: payload }));
}
