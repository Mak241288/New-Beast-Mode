import { describe, expect, it } from 'vitest';
import {
  getDayName,
  getEstimatedDuration,
  getRestTime,
  getSmartCooldownRoutine,
  getSmartWarmupRoutine,
  normalizeEquipment,
  normalizeRestSeconds,
  normalizeTargetMuscle,
  normalizeTimedReps,
} from '../utils/planRoutines';

describe('planRoutines', () => {
  it('returns localized weekday names cleanly', () => {
    expect(getDayName(1, 'en')).toBe('Sunday');
    expect(getDayName(1, 'ar')).toBe('الأحد');
    expect(getDayName(8, 'en')).toBe('Sunday');
  });

  it('resolves rest durations from restSeconds, tips, or category', () => {
    expect(getRestTime({ restSeconds: 0 }, 'en')).toBe('None');
    expect(getRestTime({ restSeconds: 90 }, 'ar')).toBe('90 ثانية');
    expect(getRestTime({ exerciseTips: 'Rest: 45s | Keep back flat' }, 'en')).toBe('45 s');
    expect(getRestTime({ category: 'WARMUP' }, 'en')).toBe('15s');
  });

  it('normalizes timed reps, rest seconds, equipment, and muscle names', () => {
    expect(normalizeTimedReps('1 min')).toBe('60s');
    expect(normalizeTimedReps('20m')).toBe('20 mins');
    expect(normalizeRestSeconds(85)).toBe('90');
    expect(normalizeEquipment('دمبلز')).toBe('Dumbbells');
    expect(normalizeTargetMuscle('تمارين الصدر')).toBe('Chest');
  });

  it('returns targeted warmup/cooldown routines using jsDelivr CDN (no Unsplash)', () => {
    const legWarmup = getSmartWarmupRoutine('Legs', 'Squat Day', 'en');
    const upperCooldown = getSmartCooldownRoutine('Chest', 'Push Day', 'ar');
    expect(legWarmup.length).toBeGreaterThanOrEqual(2);
    expect(upperCooldown.length).toBeGreaterThanOrEqual(2);
    for (const ex of [...legWarmup, ...upperCooldown]) {
      expect(ex.imageUrl).not.toContain('unsplash.com');
      expect(ex.imageUrl).toContain('cdn.jsdelivr.net');
    }
    expect(getEstimatedDuration({ isRestDay: true }, 'en')).toBe('0 mins');
    expect(getEstimatedDuration({ isRestDay: false, exercises: [{}, {}, {}] }, 'en')).toBe('34 mins');
  });
});
