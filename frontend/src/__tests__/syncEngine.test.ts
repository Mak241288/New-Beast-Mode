import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildCloudProfileSnapshot,
  clearSyncPending,
  getPendingSyncEntities,
  hasPendingSync,
  markSyncPending,
  mergeActivePlanByTimestamp,
  mergePlanHistory,
  mergeProfilesByTimestamp,
  mergeWeightLogs,
} from '../utils/syncEngine';

describe('syncEngine', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
    });
  });

  it('merges profiles using Last-Write-Wins updatedAt without losing older non-empty fields', () => {
    const olderCloud = {
      name: 'Old Name',
      currentWeight: 85,
      height: 180,
      goal: 'CUT',
      updatedAt: '2026-11-28T10:00:00.000Z',
    };
    const newerLocal = {
      name: 'Mohammad',
      currentWeight: 82.5,
      updatedAt: '2026-11-29T17:00:00.000Z',
    };

    const merged = mergeProfilesByTimestamp(newerLocal, olderCloud);
    expect(merged.name).toBe('Mohammad');
    expect(merged.currentWeight).toBe(82.5);
    expect(merged.height).toBe(180);
    expect(merged.goal).toBe('CUT');
  });

  it('prefers newer cloud profile when edited on another device', () => {
    const olderLocal = {
      name: 'Old',
      currentWeight: 90,
      updatedAt: '2026-11-20T10:00:00.000Z',
    };
    const newerCloud = {
      name: 'Updated on Laptop',
      currentWeight: 86,
      targetWeight: 80,
      updatedAt: '2026-11-29T18:00:00.000Z',
    };

    const merged = mergeProfilesByTimestamp(olderLocal, newerCloud);
    expect(merged.name).toBe('Updated on Laptop');
    expect(merged.currentWeight).toBe(86);
    expect(merged.targetWeight).toBe(80);
  });

  it('updates local active plan when cloud plan has a newer updatedAt timestamp', () => {
    const oldLocalPlan = {
      id: 1,
      title: 'Old Push Pull',
      updatedAt: '2026-11-25T10:00:00.000Z',
      dayWorkouts: [{ dayIndex: 1, exercises: [{ name: 'Bench' }] }],
    };
    const newCloudPlan = {
      id: 1,
      title: 'Updated Push Pull v2',
      updatedAt: '2026-11-29T15:00:00.000Z',
      dayWorkouts: [{ dayIndex: 1, exercises: [{ name: 'Incline DB Press' }] }],
    };

    const chosen = mergeActivePlanByTimestamp(oldLocalPlan, newCloudPlan);
    expect(chosen?.title).toBe('Updated Push Pull v2');
  });

  it('deduplicates plan history and unions weight logs by day cleanly', () => {
    const mergedHistory = mergePlanHistory(
      [{ id: 'plan_1', title: 'PPL', updatedAt: '2026-11-29T12:00:00.000Z' }],
      [
        { id: 1, title: 'PPL Old', updatedAt: '2026-11-20T12:00:00.000Z' },
        { id: 2, title: 'Upper Lower', updatedAt: '2026-11-28T12:00:00.000Z' },
      ]
    );
    expect(mergedHistory).toHaveLength(2);
    expect(mergedHistory[0].title).toBe('PPL');

    const mergedWeights = mergeWeightLogs(
      [{ weight: 81.5, date: '2026-11-29T16:00:00.000Z' }],
      [
        { weight: 82.0, date: '2026-11-29T08:00:00.000Z' },
        { weight: 83.0, date: '2026-11-28T08:00:00.000Z' },
      ]
    );
    expect(mergedWeights).toHaveLength(2);
    expect(mergedWeights[0].weight).toBe(81.5);
    expect(mergedWeights[1].weight).toBe(83.0);
  });

  it('builds compact cloud profile snapshot preserving all Profile.tsx fields and manages offline queue', () => {
    const snap = buildCloudProfileSnapshot({
      name: 'Mohammad',
      currentWeight: 80,
      targetWeight: 75,
      height: 180,
      age: 30,
      birthDate: '1996-05-10',
      fitnessGoal: 'HYPERTROPHY',
      daysPerWeek: '5',
      equipment: 'dumbbells,barbell',
      medicalConditions: 'None',
      workoutLocation: 'GYM',
      hugeTempBlob: 'x'.repeat(10000),
    });
    expect(snap.name).toBe('Mohammad');
    expect(snap.currentWeight).toBe(80);
    expect(snap.birthDate).toBe('1996-05-10');
    expect(snap.fitnessGoal).toBe('HYPERTROPHY');
    expect(snap.daysPerWeek).toBe('5');
    expect(snap.equipment).toBe('dumbbells,barbell');
    expect(snap.medicalConditions).toBe('None');
    expect(snap.hugeTempBlob).toBeUndefined();
    expect(snap.updatedAt).toBeTruthy();

    expect(hasPendingSync()).toBe(false);
    markSyncPending('profile');
    markSyncPending('plan');
    expect(getPendingSyncEntities()).toEqual(['profile', 'plan']);
    clearSyncPending(['profile']);
    expect(getPendingSyncEntities()).toEqual(['plan']);
    clearSyncPending();
    expect(hasPendingSync()).toBe(false);
  });
});
