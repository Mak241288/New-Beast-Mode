import { describe, expect, it } from 'vitest';
import {
  enrichParsedPlanWithCatalog,
  expandGymQuery,
  inferPrimaryMuscleFromDay,
  matchExerciseWithSuggestions,
  type CatalogExerciseItem,
} from '../utils/exerciseMatcher';

const SAMPLE_CATALOG: CatalogExerciseItem[] = [
  {
    id: 1,
    name_en: 'Barbell Bench Press',
    name_ar: 'ضغط الصدر بالبار المستوي',
    muscle_en: 'Chest',
    muscle_ar: 'الصدر',
    equipment_en: 'Barbell',
    equipment_ar: 'بار',
    image_url: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Barbell_Bench_Press_-_Medium_Grip/0.jpg',
    instructions_en: 'Lower bar to mid chest and press explosively.',
  },
  {
    id: 2,
    name_en: 'Incline Dumbbell Press',
    name_ar: 'ضغط الصدر المائل بالدمبل',
    muscle_en: 'Chest',
    muscle_ar: 'الصدر',
    equipment_en: 'Dumbbells',
    equipment_ar: 'دمبلز',
    image_url: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Incline_Dumbbell_Press/0.jpg',
  },
  {
    id: 3,
    name_en: 'Romanian Deadlift',
    name_ar: 'الرفعة الميتة الرومانية',
    muscle_en: 'Hamstrings',
    muscle_ar: 'الفخذ الخلفي',
    equipment_en: 'Barbell',
    equipment_ar: 'بار',
    image_url: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Romanian_Deadlift/0.jpg',
  },
  {
    id: 4,
    name_en: 'Lateral Raise',
    name_ar: 'رفرفة جانبي بالدمبل',
    muscle_en: 'Shoulders',
    muscle_ar: 'الأكتاف',
    equipment_en: 'Dumbbells',
    equipment_ar: 'دمبلز',
    image_url: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Side_Lateral_Raise/0.jpg',
  },
  {
    id: 5,
    name_en: 'Wide-Grip Lat Pulldown',
    name_ar: 'سحب عالي واسع للظهر',
    muscle_en: 'Back',
    muscle_ar: 'الظهر',
    equipment_en: 'Cable',
    equipment_ar: 'كيبل',
    image_url: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Wide-Grip_Lat_Pulldown/0.jpg',
  },
];

describe('exerciseMatcher', () => {
  it('expands common English & Arabic gym abbreviations', () => {
    expect(expandGymQuery('Incline DB Press')).toContain('dumbbell');
    expect(expandGymQuery('RDL')).toContain('romanian deadlift');
    expect(expandGymQuery('رفرفة جانبي دمبل')).toContain('lateral raise');
  });

  it('matches gym abbreviations and Arabic names confidently with library metadata', () => {
    const dbPress = matchExerciseWithSuggestions('Incline DB Press', SAMPLE_CATALOG, 'en');
    expect(dbPress.status).toBe('matched');
    expect(dbPress.bestMatch?.name_en).toBe('Incline Dumbbell Press');
    expect(dbPress.bestMatch?.imageUrl).toContain('Incline_Dumbbell_Press');

    const rdl = matchExerciseWithSuggestions('RDL', SAMPLE_CATALOG, 'en');
    expect(rdl.status).toBe('matched');
    expect(rdl.bestMatch?.name_en).toBe('Romanian Deadlift');

    const arPull = matchExerciseWithSuggestions('سحب عالي واسع للظهر', SAMPLE_CATALOG, 'ar');
    expect(arPull.status).toBe('matched');
    expect(arPull.bestMatch?.id).toBe(5);
  });

  it('enriches an entire parsed workout plan with matched entries and review suggestions', () => {
    const rawPlan = {
      title: 'Push Pull Plan',
      days: [
        {
          dayIndex: 1,
          title: 'Day 1: Push',
          isRestDay: false,
          exercises: [
            { name: 'Incline DB Press', sets: 4, reps: '8-10' },
            { name: 'Mystery Custom Movement XYZ', sets: 3, reps: '12' },
          ],
        },
      ],
    };

    const enriched = enrichParsedPlanWithCatalog(rawPlan, SAMPLE_CATALOG, 'en');
    expect(enriched.matchStats.total).toBe(2);
    expect(enriched.matchStats.matched).toBe(1);
    expect(enriched.days[0].exercises[0].originalName).toBe('Incline DB Press');
    expect(enriched.days[0].exercises[0].name).toBe('Incline Dumbbell Press');
    expect(enriched.days[0].exercises[0].matchStatus).toBe('matched');
    expect(enriched.days[0].exercises[0].imageUrl).toContain('Incline_Dumbbell_Press');
    expect(enriched.days[0].exercises[1].originalName).toBe('Mystery Custom Movement XYZ');
    expect(enriched.days[0].exercises[1].matchStatus).toBe('review');
  });

  it('infers primary muscle tab from Arabic and English day titles', () => {
    expect(inferPrimaryMuscleFromDay({ title: 'Day 1: Push (Chest & Triceps)' })).toBe('Chest');
    expect(inferPrimaryMuscleFromDay({ title: 'اليوم 2: ظهر وبايسبس' })).toBe('Back');
    expect(inferPrimaryMuscleFromDay({ focusArea: 'Legs & Quads' })).toBe('Quadriceps');
    expect(inferPrimaryMuscleFromDay({ title: 'Full Body Mix' })).toBe('ALL');
  });
});
