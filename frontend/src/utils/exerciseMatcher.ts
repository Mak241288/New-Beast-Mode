import Fuse from 'fuse.js';
import { normalizeSearchText } from './searchNormalizer';

export interface CatalogExerciseItem {
  id?: string | number;
  name?: string;
  name_en?: string;
  name_ar?: string;
  muscle_en?: string;
  muscle_ar?: string;
  targetMuscle?: string;
  equipment_en?: string;
  equipment_ar?: string;
  category?: string;
  image_url?: string;
  gif_url?: string;
  video_url?: string;
  youtube_url?: string;
  instructions_en?: string;
  instructions_ar?: string;
}

export interface ExerciseMatchSuggestion {
  id: string | number;
  name: string;
  name_en: string;
  name_ar: string;
  targetMuscle: string;
  equipment: string;
  category: string;
  imageUrl: string;
  videoUrl: string;
  exerciseTips: string;
  score: number;
}

export interface ExerciseMatchResult {
  status: 'matched' | 'review';
  confidence: number;
  bestMatch: ExerciseMatchSuggestion | null;
  suggestions: ExerciseMatchSuggestion[];
}

const GYM_ABBREVIATION_RULES: Array<[RegExp, string]> = [
  [/\bdb\b/gi, 'dumbbell'],
  [/\bbb\b/gi, 'barbell'],
  [/\bez\b/gi, 'ez bar'],
  [/\brdl\b/gi, 'romanian deadlift'],
  [/\bohp\b/gi, 'overhead shoulder press'],
  [/\binc\b/gi, 'incline'],
  [/\bdec\b/gi, 'decline'],
  [/\bext\b/gi, 'extension'],
  [/\blat\b/gi, 'lat pulldown'],
  [/\bpec\b/gi, 'chest'],
  [/\bkb\b/gi, 'kettlebell'],
  [/\bbw\b/gi, 'bodyweight'],
  [/بنش\s*برس/g, 'bench press بنش برس'],
  [/سكوات/g, 'squat سكوات'],
  [/ديد\s*ليفت|ديدليفت|ديدلفت/g, 'deadlift ديدليفت'],
  [/تجديف/g, 'row تجديف'],
  [/رفرفة|رفرفه/g, 'lateral raise رفرفة'],
  [/سحب\s*عالي/g, 'lat pulldown سحب عالي'],
  [/تفتيح|فراشة|فراشه/g, 'fly تفتيح'],
  [/عقلة|عقله/g, 'pullup عقلة'],
  [/ضغط\s*صدر/g, 'chest press ضغط صدر'],
  [/ضغط\s*كتف|ضغط\s*اكتاف/g, 'shoulder press ضغط كتف'],
  [/دمبلز|دمبل|دامبل/g, 'dumbbell دمبل'],
  [/باربل|بالبار|بار/g, 'barbell بار'],
  [/كيبل|كابل|بالكيبل/g, 'cable كيبل'],
  [/مائل|انكلاين/g, 'incline مائل'],
  [/بايسبس|باي/g, 'biceps curl بايسبس'],
  [/ترايسبس|تراي/g, 'triceps ترايسبس'],
];

export function expandGymQuery(raw: string): string {
  if (!raw) return '';
  let expanded = normalizeSearchText(raw);
  for (const [pattern, replacement] of GYM_ABBREVIATION_RULES) {
    expanded = expanded.replace(pattern, replacement);
  }
  return expanded.replace(/\s+/g, ' ').trim();
}

interface IndexedCatalogEntry {
  raw: CatalogExerciseItem;
  normEn: string;
  normAr: string;
  normMuscle: string;
  combined: string;
}

let cachedCatalogRef: CatalogExerciseItem[] | null = null;
let cachedFuse: Fuse<IndexedCatalogEntry> | null = null;
let cachedEntries: IndexedCatalogEntry[] = [];

function getMatcherIndex(catalog: CatalogExerciseItem[]): {
  fuse: Fuse<IndexedCatalogEntry>;
  entries: IndexedCatalogEntry[];
} {
  if (cachedCatalogRef === catalog && cachedFuse) {
    return { fuse: cachedFuse, entries: cachedEntries };
  }

  const entries: IndexedCatalogEntry[] = catalog.map((item) => {
    const normEn = normalizeSearchText(item.name_en || item.name || '');
    const normAr = normalizeSearchText(item.name_ar || '');
    const normMuscle = normalizeSearchText(`${item.muscle_en || ''} ${item.muscle_ar || ''}`);
    return {
      raw: item,
      normEn,
      normAr,
      normMuscle,
      combined: `${normEn} ${normAr}`.trim(),
    };
  });

  const fuse = new Fuse(entries, {
    keys: [
      { name: 'normEn', weight: 0.5 },
      { name: 'normAr', weight: 0.45 },
      { name: 'normMuscle', weight: 0.05 },
    ],
    threshold: 0.48,
    ignoreLocation: true,
    includeScore: true,
    minMatchCharLength: 2,
  });

  cachedCatalogRef = catalog;
  cachedFuse = fuse;
  cachedEntries = entries;
  return { fuse, entries };
}

function toSuggestion(
  item: CatalogExerciseItem,
  lang: 'ar' | 'en',
  score: number
): ExerciseMatchSuggestion {
  const nameEn = item.name_en || item.name || '';
  const nameAr = item.name_ar || nameEn;
  const displayName = lang === 'en' ? nameEn || nameAr : nameAr || nameEn;
  const targetMuscle =
    lang === 'en'
      ? item.muscle_en || item.targetMuscle || item.muscle_ar || 'General'
      : item.muscle_ar || item.muscle_en || item.targetMuscle || 'عام';
  const equipment =
    lang === 'en'
      ? item.equipment_en || 'Bodyweight'
      : item.equipment_ar || item.equipment_en || 'وزن الجسم';
  const exerciseTips =
    lang === 'en'
      ? item.instructions_en || item.instructions_ar || ''
      : item.instructions_ar || item.instructions_en || '';

  return {
    id: item.id ?? displayName,
    name: displayName,
    name_en: nameEn,
    name_ar: nameAr,
    targetMuscle,
    equipment,
    category: item.category || 'IRON',
    imageUrl: item.image_url || item.gif_url || '',
    videoUrl:
      item.youtube_url ||
      item.video_url ||
      `https://www.youtube.com/results?search_query=${encodeURIComponent(`${nameEn || displayName} exercise tutorial`)}`,
    exerciseTips,
    score,
  };
}

/**
 * Matches a single raw exercise name against the 4,100+ exercise catalog,
 * returning confidence, best match, and up to 3 closest suggestions for 1-Tap inline review.
 */
export function matchExerciseWithSuggestions(
  rawName: string,
  catalog: CatalogExerciseItem[],
  lang: 'ar' | 'en' = 'ar'
): ExerciseMatchResult {
  const cleanRaw = normalizeSearchText(rawName);
  if (!cleanRaw || !Array.isArray(catalog) || catalog.length === 0) {
    return { status: 'review', confidence: 0, bestMatch: null, suggestions: [] };
  }

  const { fuse, entries } = getMatcherIndex(catalog);
  const expandedQuery = expandGymQuery(rawName);

  // 1. Exact normalized match
  const exact = entries.find((e) => e.normEn === cleanRaw || e.normAr === cleanRaw);
  if (exact) {
    const exactSuggestion = toSuggestion(exact.raw, lang, 0);
    const nearby = fuse
      .search(expandedQuery, { limit: 4 })
      .map((r) => toSuggestion(r.item.raw, lang, r.score ?? 0.3))
      .filter((s) => s.id !== exactSuggestion.id)
      .slice(0, 2);

    return {
      status: 'matched',
      confidence: 1,
      bestMatch: exactSuggestion,
      suggestions: [exactSuggestion, ...nearby],
    };
  }

  // 2. Fuzzy search on both raw normalized text and gym-expanded query
  const seen = new Map<string | number, ExerciseMatchSuggestion>();
  const runSearch = (query: string) => {
    if (!query) return;
    const hits = fuse.search(query, { limit: 6 });
    for (const hit of hits) {
      const sug = toSuggestion(hit.item.raw, lang, hit.score ?? 0.5);
      const existing = seen.get(sug.id);
      if (!existing || sug.score < existing.score) {
        seen.set(sug.id, sug);
      }
    }
  };

  runSearch(cleanRaw);
  if (expandedQuery && expandedQuery !== cleanRaw) {
    runSearch(expandedQuery);
  }

  // 3. Token overlap boost so e.g. "incline db press" ranks "Incline Dumbbell Press" #1
  const queryTokens = Array.from(new Set(expandedQuery.split(' ').filter((t) => t.length >= 2)));
  const ranked = Array.from(seen.values())
    .map((sug) => {
      const targetText = `${normalizeSearchText(sug.name_en)} ${normalizeSearchText(sug.name_ar)}`;
      const matchedTokens = queryTokens.filter((tok) => targetText.includes(tok)).length;
      const overlapRatio = queryTokens.length > 0 ? matchedTokens / queryTokens.length : 0;
      const adjustedScore = Math.max(0, sug.score - overlapRatio * 0.22);
      return { ...sug, score: adjustedScore, overlapRatio };
    })
    .sort((a, b) => a.score - b.score);

  const top3 = ranked.slice(0, 3).map(({ overlapRatio: _o, ...rest }) => rest);
  const topHit = ranked[0];

  if (!topHit) {
    return { status: 'review', confidence: 0, bestMatch: null, suggestions: [] };
  }

  const confidence = Math.max(0, Math.min(1, Number((1 - topHit.score).toFixed(2))));
  const isConfident = topHit.score <= 0.26 || (topHit.overlapRatio >= 0.66 && topHit.score <= 0.36);

  return {
    status: isConfident ? 'matched' : 'review',
    confidence,
    bestMatch: isConfident ? top3[0] : null,
    suggestions: top3,
  };
}

/**
 * Enriches an entire parsed workout plan in one pass against the library catalog.
 * Confident matches get full library metadata automatically; ambiguous rows keep the user's
 * title and receive up to 3 inline 1-Tap suggestion chips.
 */
export function enrichParsedPlanWithCatalog<T extends { days?: any[] }>(
  parsedPlan: T,
  catalog: CatalogExerciseItem[],
  lang: 'ar' | 'en' = 'ar'
): Omit<T, 'days'> & { days: any[]; matchStats: { matched: number; total: number } } {
  let matchedCount = 0;
  let totalCount = 0;

  const enrichedDays = (parsedPlan.days || []).map((day: any) => {
    if (day.isRestDay || !Array.isArray(day.exercises)) {
      return day;
    }

    const enrichedExercises = day.exercises.map((ex: any) => {
      totalCount += 1;
      const originalName = typeof ex.originalName === 'string' && ex.originalName.trim()
        ? ex.originalName
        : String(ex.name || '').trim();

      // Preserve already explicitly library-matched entries
      if (ex.matchStatus === 'matched' && ex.imageUrl && ex.matchedCatalogId) {
        matchedCount += 1;
        return { ...ex, originalName };
      }

      const result = matchExerciseWithSuggestions(ex.name || '', catalog, lang);
      if (result.status === 'matched' && result.bestMatch) {
        matchedCount += 1;
        return {
          ...ex,
          originalName,
          name: result.bestMatch.name,
          targetMuscle: result.bestMatch.targetMuscle,
          category: ex.category || result.bestMatch.category,
          weight: ex.weight && ex.weight !== 'As comfortable' ? ex.weight : result.bestMatch.equipment,
          exerciseTips: ex.exerciseTips || result.bestMatch.exerciseTips,
          imageUrl: result.bestMatch.imageUrl,
          videoUrl: result.bestMatch.videoUrl,
          matchedCatalogId: result.bestMatch.id,
          matchStatus: 'matched',
          matchConfidence: result.confidence,
          matchSuggestions: result.suggestions,
        };
      }

      return {
        ...ex,
        originalName,
        matchStatus: 'review',
        matchConfidence: result.confidence,
        matchSuggestions: result.suggestions,
      };
    });

    return {
      ...day,
      exercises: enrichedExercises,
    };
  });

  return {
    ...parsedPlan,
    days: enrichedDays,
    matchStats: { matched: matchedCount, total: totalCount },
  };
}

/**
 * Infers the best initial ExercisePickerModal muscle tab from a workout day's title/focusArea.
 * Matches the exact keys used in ExercisePickerModal's MUSCLE_TABS.
 */
export function inferPrimaryMuscleFromDay(day?: { title?: string; focusArea?: string } | null): string {
  if (!day) return 'ALL';
  const text = normalizeSearchText(`${day.focusArea || ''} ${day.title || ''}`);
  if (!text) return 'ALL';

  if (text.includes('chest') || text.includes('push') || text.includes('صدر') || text.includes('دفع')) {
    return 'Chest';
  }
  if (text.includes('back') || text.includes('pull') || text.includes('lat') || text.includes('ظهر') || text.includes('سحب')) {
    return 'Back';
  }
  if (text.includes('shoulder') || text.includes('delt') || text.includes('كتف') || text.includes('اكتاف')) {
    return 'Shoulders';
  }
  if (text.includes('hamstring') || text.includes('glute') || text.includes('خلفي') || text.includes('ارداف')) {
    return 'Hamstrings';
  }
  if (text.includes('leg') || text.includes('quad') || text.includes('lower') || text.includes('squat') || text.includes('ارجل') || text.includes('رجل') || text.includes('سفلي')) {
    return 'Quadriceps';
  }
  if (text.includes('bicep') || text.includes('بايسبس') || text.includes('باي')) {
    return 'Biceps';
  }
  if (text.includes('tricep') || text.includes('ترايسبس') || text.includes('تراي')) {
    return 'Triceps';
  }
  if (text.includes('abs') || text.includes('core') || text.includes('بطن') || text.includes('كور')) {
    return 'Abs';
  }
  if (text.includes('calf') || text.includes('calves') || text.includes('سمانه') || text.includes('بطات')) {
    return 'Calves';
  }
  if (text.includes('cardio') || text.includes('hiit') || text.includes('كارديو')) {
    return 'Cardio';
  }

  return 'ALL';
}
