import { describe, expect, it } from 'vitest';
import {
  calculateSessionMetrics,
  calculateSessionVolumeKg,
  parseRepsCount,
} from '../utils/workoutMetrics';

describe('workoutMetrics', () => {
  it('parses numeric and string rep values safely', () => {
    expect(parseRepsCount(12)).toBe(12);
    expect(parseRepsCount('10')).toBe(10);
    expect(parseRepsCount('8-12')).toBe(8);
    expect(parseRepsCount('15 reps')).toBe(15);
    expect(parseRepsCount('')).toBe(0);
    expect(parseRepsCount(null)).toBe(0);
  });

  it('computes real total volume only for completed sets', () => {
    const logs = {
      0: [
        { weight: '80kg', reps: '10', completed: true },
        { weight: '80', reps: '8', completed: true },
        { weight: '100kg', reps: '10', completed: false },
      ],
      1: [
        { weight: '22.5 كجم', reps: 12, completed: true },
        { weight: 'Bodyweight', reps: '15', completed: true },
      ],
    };

    // 80*10 (800) + 80*8 (640) + 22.5*12 (270) = 1710
    expect(calculateSessionVolumeKg(logs)).toBe(1710);
  });

  it('returns 0 volume for bodyweight-only or empty sessions', () => {
    expect(calculateSessionVolumeKg({})).toBe(0);
    expect(calculateSessionVolumeKg(null)).toBe(0);
    expect(
      calculateSessionVolumeKg({
        0: [{ weight: 'وزن الجسم', reps: '20', completed: true }],
      })
    ).toBe(0);
  });

  it('calculates real session duration, calories, and completed sets without fake defaults', () => {
    const metrics = calculateSessionMetrics(
      {
        0: [
          { weight: '60', reps: '10', completed: true },
          { weight: '60', reps: '10', completed: false },
        ],
      },
      1800 // 30 min
    );

    expect(metrics.totalVolumeKg).toBe(600);
    expect(metrics.completedSets).toBe(1);
    expect(metrics.durationMinutes).toBe(30);
    expect(metrics.caloriesBurned).toBe(225);
  });
});
