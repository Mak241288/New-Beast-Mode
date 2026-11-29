import { parseWeightKg } from './plateCalculator';

export interface LoggedSetEntry {
  weight?: string | number | null;
  reps?: string | number | null;
  completed?: boolean;
}

export interface SessionMetrics {
  totalVolumeKg: number;
  completedSets: number;
  durationMinutes: number;
  caloriesBurned: number;
}

/**
 * Parses a reps string like "12", "8-12", or "10 reps" into a positive integer.
 * For ranges like "8-12", returns the upper-bound or midpoint? Uses the first concrete number
 * (the minimum completed reps target) unless a single number is logged.
 */
export function parseRepsCount(raw?: string | number | null): number {
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
  if (!raw) return 0;
  const match = String(raw).match(/(\d+)/);
  if (!match) return 0;
  const val = parseInt(match[1], 10);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

/**
 * Computes real total volume lifted (kg) across all completed sets: sum(weightKg * reps).
 * Bodyweight or unweighted sets (weight <= 0) contribute 0 kg rather than fabricating numbers.
 */
export function calculateSessionVolumeKg(
  setLogs?: Record<string | number, LoggedSetEntry[] | undefined> | null
): number {
  if (!setLogs) return 0;
  let total = 0;
  for (const sets of Object.values(setLogs)) {
    if (!Array.isArray(sets)) continue;
    for (const set of sets) {
      if (!set?.completed) continue;
      const weightKg = parseWeightKg(set.weight);
      const reps = parseRepsCount(set.reps);
      if (weightKg > 0 && reps > 0) {
        total += weightKg * reps;
      }
    }
  }
  return Math.round(total);
}

/**
 * Computes real session metrics (volume, completed sets, duration, estimated kcal)
 * from live set logs and elapsed time.
 */
export function calculateSessionMetrics(
  setLogs?: Record<string | number, LoggedSetEntry[] | undefined> | null,
  elapsedSeconds = 0
): SessionMetrics {
  let completedSets = 0;
  if (setLogs) {
    for (const sets of Object.values(setLogs)) {
      if (!Array.isArray(sets)) continue;
      for (const s of sets) {
        if (s?.completed) completedSets += 1;
      }
    }
  }

  const totalVolumeKg = calculateSessionVolumeKg(setLogs);
  const safeSeconds = Math.max(0, Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0);
  const durationMinutes = safeSeconds > 0 ? Math.max(1, Math.round(safeSeconds / 60)) : 0;
  const caloriesBurned = safeSeconds > 0 ? Math.max(1, Math.round((safeSeconds / 60) * 7.5)) : 0;

  return {
    totalVolumeKg,
    completedSets,
    durationMinutes,
    caloriesBurned,
  };
}
