import { describe, it, expect, beforeEach, vi } from 'vitest';
import { cacheStore } from '../utils/cacheStore';

const mockSingle = vi.fn();
const mockMaybeSingle = vi.fn();
const mockGetSession = vi.fn();
const mockUpdateUser = vi.fn();

vi.mock('../services/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      updateUser: (arg: any) => mockUpdateUser(arg),
    },
    from: () => ({
      upsert: () => ({
        select: () => ({
          single: () => mockSingle(),
        }),
      }),
      select: () => ({
        eq: () => ({
          maybeSingle: () => mockMaybeSingle(),
        }),
      }),
    }),
  },
}));

import {
  buildMergedCloudStatePayload,
  hydrateLocalCacheFromCloudState,
  loadCloudState,
  resetCloudStateMemory,
  saveCloudState,
} from '../services/cloudStateService';

describe('cloudStateService — Single Source of Truth', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
        setItem: (k: string, v: string) => { store.set(k, String(v)); },
        removeItem: (k: string) => { store.delete(k); },
        clear: () => { store.clear(); },
        key: (i: number) => Array.from(store.keys())[i] ?? null,
        get length() { return store.size; },
      },
    });
    cacheStore.clearAll();
    resetCloudStateMemory();
    vi.clearAllMocks();
    mockUpdateUser.mockResolvedValue({ data: { user: null }, error: null });
  });

  it('hydrates Profile, Active Plan, Plan History & Weight Logs cleanly after full logout wipe', () => {
    const cloudRow = {
      user_id: 'uid-1111',
      email: 'mohammad@fit.mkhateeb.com',
      profile: {
        name: 'Mohammad',
        height: 180,
        currentWeight: 82,
        targetWeight: 76,
        age: 30,
        updatedAt: '2026-11-29T18:00:00.000Z',
      },
      active_plan: {
        id: 'plan_ppl',
        title: 'Push Pull Legs Pro',
        active: true,
        updatedAt: '2026-11-29T18:00:00.000Z',
        days: [{ dayIndex: 1, title: 'Push', exercises: [{ id: 1, name: 'Bench Press' }] }],
        dayWorkouts: [{ dayIndex: 1, title: 'Push', exercises: [{ id: 1, name: 'Bench Press' }] }],
      },
      plan_history: [
        {
          id: 'plan_ppl',
          title: 'Push Pull Legs Pro',
          active: true,
          updatedAt: '2026-11-29T18:00:00.000Z',
          days: [{ dayIndex: 1, title: 'Push', exercises: [{ id: 1, name: 'Bench Press' }] }],
        },
      ],
      weight_logs: [{ weight: 82, date: '2026-11-29T08:00:00.000Z' }],
      check_ins: [],
      prefs: { theme: 'dark', colorTheme: 'volt' },
    };

    hydrateLocalCacheFromCloudState(cloudRow);

    const profile = cacheStore.get<any>('user_profile');
    const activePlan = cacheStore.get<any>('active_plan');
    const stats = cacheStore.get<any>('user_stats');

    expect(profile?.height).toBe(180);
    expect(profile?.currentWeight).toBe(82);
    expect(activePlan?.title).toBe('Push Pull Legs Pro');
    expect(stats?.weightHistory?.length).toBe(1);
    expect(stats?.currentWeight).toBe(82);
  });

  it('preserves existing cloud Workout Plan when saving a Profile-only edit', () => {
    hydrateLocalCacheFromCloudState({
      user_id: 'uid-1111',
      email: 'mohammad@fit.mkhateeb.com',
      profile: { name: 'Mohammad', height: 180, updatedAt: '2026-11-29T10:00:00.000Z' },
      active_plan: {
        id: 'real_plan',
        title: 'Upper Lower Split',
        active: true,
        updatedAt: '2026-11-29T10:00:00.000Z',
        dayWorkouts: [{ dayIndex: 1, title: 'Upper', exercises: [{ id: 1, name: 'Row' }] }],
      },
      plan_history: [],
      weight_logs: [],
      check_ins: [],
      prefs: {},
    });

    // Simulate placeholder overwriting local active_plan before user edits Profile
    cacheStore.set('active_plan', {
      id: 'default_placeholder',
      title: 'Starter Plan',
      isDefaultPlaceholder: true,
      dayWorkouts: [{ dayIndex: 1, title: 'Day 1', exercises: [] }],
    });

    const payload = buildMergedCloudStatePayload('mohammad@fit.mkhateeb.com', {
      profile: { height: 181, currentWeight: 80, updatedAt: '2026-11-29T19:00:00.000Z' },
    });

    expect(payload.profile.height).toBe(181);
    expect(payload.profile.currentWeight).toBe(80);
    expect(payload.active_plan?.title).toBe('Upper Lower Split');
  });

  it('verifies direct Supabase upsert ONLY when matching user_id row is returned', async () => {
    mockGetSession.mockResolvedValue({
      data: {
        session: {
          user: { id: 'uid-2222', email: 'athlete@fit.mkhateeb.com', user_metadata: {} },
        },
      },
    });
    mockSingle.mockResolvedValue({
      data: { user_id: 'uid-2222', updated_at: '2026-11-29T20:00:00.000Z', version: 2 },
      error: null,
    });

    const mockBackend = vi.fn();
    const res = await saveCloudState(mockBackend, {
      profile: { name: 'Ali', height: 175, updatedAt: '2026-11-29T20:00:00.000Z' },
    });

    expect(res.saved).toBe(true);
    expect(res.verified).toBe(true);
    expect(res.source).toBe('supabase_table');
    expect(mockBackend).not.toHaveBeenCalled();
  });

  it('NEVER fakes success on 0 rows and seamlessly falls back to Backend API when Supabase fails', async () => {
    mockGetSession.mockResolvedValue({
      data: {
        session: {
          user: { id: 'uid-3333', email: 'athlete@fit.mkhateeb.com', user_metadata: {} },
        },
      },
    });
    // Simulate Supabase throwing Failed to fetch
    mockSingle.mockRejectedValue(new TypeError('Failed to fetch'));

    const mockBackendSuccess = vi.fn().mockResolvedValue({
      success: true,
      verified: true,
      userId: 'uid-3333',
      version: 3,
      updatedAt: '2026-11-29T20:05:00.000Z',
    });

    const res = await saveCloudState(mockBackendSuccess, {
      profile: { name: 'Ali', height: 175, updatedAt: '2026-11-29T20:05:00.000Z' },
    });

    expect(res.saved).toBe(true);
    expect(res.verified).toBe(true);
    expect(res.source).toBe('backend_api');
    expect(mockBackendSuccess).toHaveBeenCalledWith(
      '/sync/cloud-state',
      expect.objectContaining({ method: 'PUT' })
    );

    // And if BOTH Supabase returns 0 rows (null data, null error) AND Backend fails -> MUST report saved: false!
    mockSingle.mockResolvedValue({ data: null, error: null });
    const mockBackendFail = vi.fn().mockResolvedValue(null);
    const failedRes = await saveCloudState(mockBackendFail, {
      profile: { name: 'Ali', height: 176, updatedAt: '2026-11-29T20:06:00.000Z' },
    });

    expect(failedRes.saved).toBe(false);
    expect(failedRes.verified).toBe(false);
    expect(failedRes.error).toContain('0 persisted rows');
  });

  it('loads from Backend fallback if direct Supabase select throws network error', async () => {
    mockGetSession.mockResolvedValue({
      data: {
        session: {
          user: { id: 'uid-4444', email: 'athlete@fit.mkhateeb.com' },
        },
      },
    });
    mockMaybeSingle.mockRejectedValue(new TypeError('Failed to fetch'));

    const mockBackendLoad = vi.fn().mockResolvedValue({
      success: true,
      exists: true,
      state: {
        user_id: 'uid-4444',
        email: 'athlete@fit.mkhateeb.com',
        profile: { name: 'Omar', height: 185, currentWeight: 88, updatedAt: '2026-11-29T20:10:00.000Z' },
        active_plan: null,
        plan_history: [],
        weight_logs: [],
        check_ins: [],
        prefs: {},
      },
    });

    const res = await loadCloudState(mockBackendLoad);
    expect(res.loaded).toBe(true);
    expect(res.exists).toBe(true);
    expect(res.source).toBe('backend_api');
    expect(cacheStore.get<any>('user_profile')?.height).toBe(185);
  });

  it('replaces active_plan & plan_history authoritatively on plan switch/delete when replacePlans is true', () => {
    const planA = {
      id: 'plan_aaa',
      title: 'Old Plan A',
      active: true,
      updatedAt: '2026-11-29T10:00:00.000Z',
      dayWorkouts: [{ dayIndex: 1, title: 'Day 1', exercises: [{ id: 1, name: 'Squat' }] }],
    };
    const planB = {
      id: 'plan_bbb',
      title: 'New Plan B',
      active: true,
      updatedAt: '2026-11-30T06:00:00.000Z',
      dayWorkouts: [{ dayIndex: 1, title: 'Push', exercises: [{ id: 2, name: 'Bench' }] }],
    };

    hydrateLocalCacheFromCloudState({
      user_id: 'uid-5555',
      email: 'athlete@fit.mkhateeb.com',
      profile: { name: 'Mohammad', height: 180, updatedAt: '2026-11-29T10:00:00.000Z' },
      active_plan: planA,
      plan_history: [planA],
      weight_logs: [],
      check_ins: [],
      prefs: {},
    });

    // User switches to Plan B and deletes Plan A
    const payload = buildMergedCloudStatePayload(
      'athlete@fit.mkhateeb.com',
      {
        active_plan: planB,
        plan_history: [planB],
      },
      { replacePlans: true }
    );

    expect(payload.active_plan?.id).toBe('plan_bbb');
    expect(payload.plan_history).toHaveLength(1);
    expect(payload.plan_history[0].id).toBe('plan_bbb');
    expect(payload.profile.height).toBe(180);
  });
});
