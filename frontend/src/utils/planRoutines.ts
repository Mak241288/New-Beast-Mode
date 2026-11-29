/**
 * Pure helper functions for workout plan routines, day labels, rest parsing,
 * and estimated session duration.
 */

export function getDayName(index: number, lang: 'ar' | 'en'): string {
  const daysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const daysAr = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const normalized = ((index - 1) % 7 + 7) % 7;
  return lang === 'en' ? daysEn[normalized] : daysAr[normalized];
}

export function getRestTime(ex: any, lang: 'ar' | 'en'): string {
  if (!ex) return lang === 'en' ? '90s' : '90 ثانية';
  if (ex.restSeconds !== undefined && ex.restSeconds !== null && String(ex.restSeconds).trim() !== '') {
    const s = parseInt(String(ex.restSeconds), 10);
    if (s === 0) return lang === 'en' ? 'None' : 'بدون';
    return `${s} ${lang === 'en' ? 's' : 'ثانية'}`;
  }
  if (ex.rest && String(ex.rest).trim()) {
    return String(ex.rest);
  }
  const tips =
    typeof ex.exerciseTips === 'string'
      ? ex.exerciseTips
      : typeof ex.exerciseTips === 'object' && ex.exerciseTips !== null
        ? JSON.stringify(ex.exerciseTips)
        : String(ex.exerciseTips || '');
  if (tips) {
    const match = tips.match(/(?:راحة|Rest|rest)[:\s]*(\d+)\s*(?:s|ثانية|seconds|sec)?/i);
    if (match && match[1]) {
      return `${match[1]} ${lang === 'en' ? 's' : 'ثانية'}`;
    }
  }
  const cat = String(ex.category || '').toUpperCase();
  if (cat === 'WARMUP' || cat === 'COOLDOWN' || cat === 'STRETCH') return lang === 'en' ? '15s' : '15 ثانية';
  if (cat === 'HIIT' || cat === 'CARDIO') return lang === 'en' ? '30s' : '30 ثانية';
  if (cat === 'YOGA' || cat === 'PILATES') return lang === 'en' ? 'None' : 'بدون';
  return lang === 'en' ? '90s' : '90 ثانية';
}

export function getEstimatedDuration(dw: any, lang: 'ar' | 'en'): string {
  if (dw.isRestDay) return lang === 'en' ? '0 mins' : '0 دقيقة';
  const count = dw.exercises ? dw.exercises.length : 0;
  const mins = count * 8 + 10;
  return lang === 'en' ? `${mins} mins` : `${mins} دقيقة`;
}

export function getSmartWarmupRoutine(focus = '', title = '', lang: 'ar' | 'en' = 'ar') {
  const text = `${focus} ${title}`.toLowerCase();
  const isLower =
    text.includes('leg') ||
    text.includes('أرجل') ||
    text.includes('قرفصاء') ||
    text.includes('فخذ') ||
    text.includes('squat');
  const isCore =
    text.includes('ab') || text.includes('بطن') || text.includes('core') || text.includes('كور');

  if (isLower) {
    return [
      {
        name: lang === 'en' ? 'Standing Hip Circles (Warmup)' : 'دوائر الورك لليونة الحوض (إحماء)',
        targetMuscle: 'Glutes',
        category: 'WARMUP',
        sets: 1,
        reps: '45s',
        weight: 'Bodyweight',
        exerciseTips:
          lang === 'en'
            ? 'Rotate hips in slow wide circles to lubricate joints.'
            : 'تدوير الحوض في دوائر واسعة وبطيئة لتليين المفاصل وتفادي الإصابات.',
        imageUrl: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Ankle_Circles/0.jpg',
        videoUrl: 'https://www.youtube.com/results?search_query=Hip+circles+mobility+warmup',
      },
      {
        name: lang === 'en' ? 'Bodyweight Air Squats (Warmup)' : 'سكوات بوزن الجسم لتنشيط الأرجل (إحماء)',
        targetMuscle: 'Quadriceps',
        category: 'WARMUP',
        sets: 1,
        reps: '15',
        weight: 'Bodyweight',
        exerciseTips:
          lang === 'en'
            ? 'Perform smooth squats to prime quads and knees.'
            : 'أداء نزول وصعود انسيابي لضخ الدم في عضلات الفخذ والمفاصل.',
        imageUrl: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Bodyweight_Squat/0.jpg',
        videoUrl: 'https://www.youtube.com/results?search_query=bodyweight+air+squat+warmup',
      },
    ];
  }

  if (isCore) {
    return [
      {
        name: lang === 'en' ? 'Cat-Cow Mobility Stretch (Warmup)' : 'إطالة القطة والبقرة لمرونة الظهر (إحماء)',
        targetMuscle: 'Back',
        category: 'WARMUP',
        sets: 1,
        reps: '60s',
        weight: 'Bodyweight',
        exerciseTips:
          lang === 'en'
            ? 'Alternate arching and rounding your spine.'
            : 'تقويس وتمديد فقرات الظهر بالتناوب لزيادة المرونة وتنشيط الكور.',
        imageUrl: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Cat_Stretch/0.jpg',
        videoUrl: 'https://www.youtube.com/results?search_query=cat+cow+stretch+warmup',
      },
      {
        name: lang === 'en' ? 'Jumping Jacks (Cardio Activation)' : 'القفز وفتح الرجلين لرفع النبض (إحماء)',
        targetMuscle: 'Full Body',
        category: 'WARMUP',
        sets: 1,
        reps: '60s',
        weight: 'Bodyweight',
        exerciseTips:
          lang === 'en'
            ? 'Elevate heart rate and body temperature.'
            : 'رفع نبضات القلب وتهيئة كامل عضلات الجسم للحرق.',
        imageUrl: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Jumping_Jacks/0.jpg',
        videoUrl: 'https://www.youtube.com/results?search_query=jumping+jacks+warmup',
      },
    ];
  }

  return [
    {
      name: lang === 'en' ? 'Arm Circles & Rotator Cuff (Warmup)' : 'دوائر الذراعين وتنشيط الكتف (إحماء)',
      targetMuscle: 'Shoulders',
      category: 'WARMUP',
      sets: 1,
      reps: '45s',
      weight: 'Bodyweight',
      exerciseTips:
        lang === 'en'
          ? 'Make small then large circles to warm up shoulder capsules.'
          : 'عمل دوائر للأمام والخلف لتسخين مفصل الكتف والأوتار الحساسة.',
      imageUrl: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Arm_Circles/0.jpg',
      videoUrl: 'https://www.youtube.com/results?search_query=Arm+circles+rotator+cuff+warmup',
    },
    {
      name: lang === 'en' ? 'Jumping Jacks (Full Body Activation)' : 'القفز وفتح الرجلين (إحماء عام لرفع الحرارة)',
      targetMuscle: 'Full Body',
      category: 'WARMUP',
      sets: 1,
      reps: '60s',
      weight: 'Bodyweight',
      exerciseTips:
        lang === 'en'
          ? 'Raise heart rate and prepare nervous system.'
          : 'تنشيط الدورة الدموية والجهاز العصبي قبل بدء الأوزان.',
      imageUrl: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Jumping_Jacks/0.jpg',
      videoUrl: 'https://www.youtube.com/results?search_query=Jumping+Jacks+warmup',
    },
  ];
}

export function getSmartCooldownRoutine(focus = '', title = '', lang: 'ar' | 'en' = 'ar') {
  const text = `${focus} ${title}`.toLowerCase();
  const isLower =
    text.includes('leg') ||
    text.includes('أرجل') ||
    text.includes('قرفصاء') ||
    text.includes('فخذ') ||
    text.includes('squat');

  if (isLower) {
    return [
      {
        name: lang === 'en' ? 'Lying Glute & Hamstring Stretch' : 'إطالة الأرداف والفخذ الخلفي مستلقياً (استشفاء)',
        targetMuscle: 'Glutes',
        category: 'COOLDOWN',
        sets: 1,
        reps: '45s/leg',
        weight: 'Bodyweight',
        exerciseTips:
          lang === 'en'
            ? 'Relieve tension in glutes and sciatic nerve.'
            : 'تفكيك الشد في عضلات المؤخرة والعصب الوركي بعد مجهود الأرجل.',
        imageUrl: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Lying_Glute/0.jpg',
        videoUrl: 'https://www.youtube.com/results?search_query=lying+glute+stretch+recovery',
      },
      {
        name: lang === 'en' ? 'Wall Calf Stretch & Ankle Relief' : 'إطالة السمانة على الحائط (استشفاء)',
        targetMuscle: 'Calves',
        category: 'COOLDOWN',
        sets: 1,
        reps: '40s/leg',
        weight: 'Bodyweight',
        exerciseTips:
          lang === 'en'
            ? 'Static stretch for gastrocnemius & Achilles tendon.'
            : 'استطالة ثابتة لعضلة السمانة وأوتار القدم لتهدئة الشد العضلي.',
        imageUrl: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Calf_Stretch_Hands_Against_Wall/0.jpg',
        videoUrl: 'https://www.youtube.com/results?search_query=wall+calf+stretch',
      },
    ];
  }

  return [
    {
      name: lang === 'en' ? 'Behind Head Chest & Shoulder Stretch' : 'إطالة الصدر والكتف خلف الرأس (استشفاء)',
      targetMuscle: 'Chest',
      category: 'COOLDOWN',
      sets: 1,
      reps: '45s',
      weight: 'Bodyweight',
      exerciseTips:
        lang === 'en'
          ? 'Clasp hands behind head and gently open chest.'
          : 'شبك اليدين خلف الرأس وفتح الصدر بلطف للاسترخاء.',
      imageUrl: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Behind_Head_Chest_Stretch/0.jpg',
      videoUrl: 'https://www.youtube.com/results?search_query=behind+head+chest+stretch',
    },
    {
      name: lang === 'en' ? 'Seated Overhead Lat & Spine Stretch' : 'الإطالة العلوية للظهر والعمود الفقري (استشفاء)',
      targetMuscle: 'Back',
      category: 'COOLDOWN',
      sets: 1,
      reps: '45s',
      weight: 'Bodyweight',
      exerciseTips:
        lang === 'en'
          ? 'Lengthen spine and decompress upper back.'
          : 'تمديد فقرات الظهر وتفكيك الضغط بعد أوزان السحب والدفع.',
      imageUrl: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Overhead_Lat/0.jpg',
      videoUrl: 'https://www.youtube.com/results?search_query=seated+lat+stretch+recovery',
    },
  ];
}

export function normalizeTimedReps(val: any): string {
  if (!val) return '45s';
  const s = String(val).trim().toLowerCase();

  if (s.includes('20m') || s.includes('20 min') || s.includes('20 دقيق') || s === '20') return '20 mins';
  if (s.includes('15m') || s.includes('15 min') || s.includes('15 دقيق') || s === '15') return '15 mins';
  if (s.includes('10m') || s.includes('10 min') || s.includes('10 دقيق') || s === '10') return '10 mins';
  if (s.includes('5m') || s.includes('5 min') || s.includes('5 دقيق') || s === '5') return '5 mins';
  if (s.includes('2m') || s.includes('2 min') || s.includes('2 دقيق') || s.includes('دقيقتين') || s.includes('120') || s === '2') return '2 mins';
  if (s.includes('90') || s.includes('1.5')) return '90s';
  if (s.includes('60') || s.includes('1m') || s.includes('1 min') || s.includes('دقيقة واحدة') || s.includes('دقيق') || s === '60' || s === '1') return '60s';
  if (s.includes('45') || s === '45s') return '45s';
  if (s.includes('30') || s === '30s') return '30s';

  return '45s';
}

export function normalizeRestSeconds(val: any): string {
  const num = parseInt(String(val), 10) || 60;
  if (num <= 35) return '30';
  if (num <= 50) return '45';
  if (num <= 75) return '60';
  if (num <= 105) return '90';
  if (num <= 150) return '120';
  return '180';
}

export function normalizeEquipment(val: any): string {
  if (!val) return 'Dumbbells';
  const s = String(val).toLowerCase();
  if (s.includes('وزن') || s.includes('bodyweight') || s.includes('body weight')) return 'Bodyweight';
  if (s.includes('بار') || s.includes('barbell')) return 'Barbell';
  if (s.includes('دمبل') || s.includes('دامبل') || s.includes('dumbbell')) return 'Dumbbells';
  if (s.includes('كيبل') || s.includes('كابل') || s.includes('cable')) return 'Cable';
  if (s.includes('جهاز كارديو') || s.includes('cardio machine') || s.includes('treadmill') || s.includes('bike')) return 'Cardio Machine';
  if (s.includes('جهاز') || s.includes('أجهزة') || s.includes('machine')) return 'Machine';
  return val;
}

export function normalizeTargetMuscle(val: any): string {
  if (!val) return 'Chest';
  const s = String(val).toLowerCase();
  if (s.includes('صدر') || s.includes('chest')) return 'Chest';
  if (s.includes('ظهر') || s.includes('back') || s.includes('lat')) return 'Back';
  if (s.includes('كتف') || s.includes('أكتاف') || s.includes('shoulder') || s.includes('delt')) return 'Shoulders';
  if (s.includes('خلفي') || s.includes('hamstring') || s.includes('glute')) return 'Hamstrings';
  if (s.includes('أرجل') || s.includes('quad') || s.includes('leg') || s.includes('فخذ')) return 'Quadriceps';
  if (s.includes('باي') || s.includes('bicep')) return 'Biceps';
  if (s.includes('تراي') || s.includes('tricep')) return 'Triceps';
  if (s.includes('بطن') || s.includes('abs') || s.includes('core')) return 'Abs';
  if (s.includes('سمانة') || s.includes('calf') || s.includes('calves')) return 'Calves';
  if (s.includes('كارديو') || s.includes('cardio') || s.includes('لياقة')) return 'Cardio';
  if (s.includes('شامل') || s.includes('full')) return 'Full Body';
  return val;
}
