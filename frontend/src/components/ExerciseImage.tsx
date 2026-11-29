import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Dumbbell, Pause, Play } from 'lucide-react';

interface ExerciseImageProps {
  src?: string | null;
  step2?: string | null;
  alt?: string;
  muscle?: string | null;
  className?: string;
  style?: React.CSSProperties;
  autoAnimate?: boolean;
  showBadge?: boolean;
}

// In-Memory Global Image Preload Cache to eliminate mobile flicker
const PRELOAD_CACHE = new Set<string>();

// Convert GitHub raw URLs to ultra-fast jsDelivr CDN to bypass CORS & rate limits
function toCdnUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.includes('raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/')) {
    return trimmed.replace(
      'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/',
      'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/'
    );
  }
  return trimmed;
}

// Extensive Mapping of Common Bodybuilding Exercise Names to Verified 2-Frame CDN Datasets
const EXERCISE_DB_NAME_MAP: Record<string, string> = {
  'seated dumbbell shoulder press': 'Dumbbell_Seated_Shoulder_Press',
  'dumbbell shoulder press': 'Dumbbell_Shoulder_Press',
  'barbell shoulder press': 'Barbell_Shoulder_Press',
  'overhead press': 'Overhead_Press',
  'military press': 'Military_Press',
  'lateral raise': 'Dumbbell_Lateral_Raise',
  'dumbbell lateral raise': 'Dumbbell_Lateral_Raise',
  'front raise': 'Dumbbell_Front_Raise',
  'barbell bench press': 'Barbell_Bench_Press',
  'bench press': 'Barbell_Bench_Press',
  'incline dumbbell press': 'Incline_Dumbbell_Press',
  'incline barbell bench press': 'Incline_Barbell_Bench_Press',
  'incline dumbbell bench press': 'Incline_Dumbbell_Press',
  'dumbbell flyes': 'Dumbbell_Flyes',
  'dumbbell chest flyes': 'Dumbbell_Flyes',
  'cable crossover': 'Cable_Crossover',
  'push up': 'Push_Up',
  'pushups': 'Push_Up',
  'pull up': 'Pull_Up',
  'pullups': 'Pull_Up',
  'lat pulldown': 'Cable_Lat_Pulldown',
  'cable lat pulldown': 'Cable_Lat_Pulldown',
  'barbell bent over row': 'Barbell_Bent_Over_Row',
  'bent over row': 'Barbell_Bent_Over_Row',
  'seated cable row': 'Cable_Seated_Row',
  'deadlift': 'Barbell_Deadlift',
  'romanian deadlift': 'Romanian_Deadlift',
  'barbell squat': 'Barbell_Full_Squat',
  'squat': 'Barbell_Full_Squat',
  'leg press': 'Sled_45_Leg_Press',
  'leg extension': 'Lever_Leg_Extension',
  'leg curl': 'Lever_Lying_Leg_Curl',
  'lying leg curl': 'Lever_Lying_Leg_Curl',
  'calf raise': 'Standing_Calf_Raises',
  'barbell bicep curl': 'Barbell_Curl',
  'dumbbell bicep curl': 'Dumbbell_Bicep_Curl',
  'hammer curl': 'Dumbbell_Hammer_Curl',
  'triceps rope pushdown': 'Cable_Rope_Pushdown',
  'rope pushdown': 'Cable_Rope_Pushdown',
  'skull crusher': 'Barbell_Lying_Triceps_Extension',
  'dips': 'Chest_Dip',
  'plank': 'Plank',
  'hanging leg raise': 'Hanging_Leg_Raise',
  'crunch': 'Crunches',
};

function resolveExerciseFramesByName(name?: string): { frame0: string; frame1: string } | null {
  if (!name) return null;
  let clean = name.toLowerCase().trim();
  const parenMatch = clean.match(/\(([^)]+)\)/);
  if (parenMatch && /[a-z]/.test(parenMatch[1])) {
    clean = parenMatch[1].trim();
  }

  for (const [key, folder] of Object.entries(EXERCISE_DB_NAME_MAP)) {
    if (clean.includes(key) || key.includes(clean)) {
      const base = `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/${folder}`;
      return { frame0: `${base}/0.jpg`, frame1: `${base}/1.jpg` };
    }
  }

  return null;
}

type MuscleZone =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'arms'
  | 'legs'
  | 'glutes'
  | 'abs'
  | 'calves'
  | 'cardio'
  | 'general';

function classifyMuscleZone(muscle?: string | null): { zone: MuscleZone; accent: string; label: string } {
  const m = (muscle || '').toLowerCase();
  if (m.includes('chest') || m.includes('pec') || m.includes('صدر')) {
    return { zone: 'chest', accent: '#00d2ff', label: muscle || 'Chest' };
  }
  if (m.includes('back') || m.includes('lat') || m.includes('trap') || m.includes('ظهر') || m.includes('مجنص')) {
    return { zone: 'back', accent: '#10b981', label: muscle || 'Back' };
  }
  if (m.includes('shoulder') || m.includes('delt') || m.includes('أكتاف') || m.includes('كتف')) {
    return { zone: 'shoulders', accent: '#a855f7', label: muscle || 'Shoulders' };
  }
  if (m.includes('bicep') || m.includes('tricep') || m.includes('forearm') || m.includes('arm') || m.includes('باي') || m.includes('تراي') || m.includes('ذراع') || m.includes('ساعد')) {
    return { zone: 'arms', accent: '#f59e0b', label: muscle || 'Arms' };
  }
  if (m.includes('quad') || m.includes('hamstring') || m.includes('thigh') || m.includes('leg') || m.includes('أرجل') || m.includes('فخذ')) {
    return { zone: 'legs', accent: '#3b82f6', label: muscle || 'Legs' };
  }
  if (m.includes('glute') || m.includes('hip') || m.includes('أرداف')) {
    return { zone: 'glutes', accent: '#ec4899', label: muscle || 'Glutes' };
  }
  if (m.includes('ab') || m.includes('core') || m.includes('oblique') || m.includes('بطن')) {
    return { zone: 'abs', accent: '#f97316', label: muscle || 'Core' };
  }
  if (m.includes('calf') || m.includes('calves') || m.includes('سمانة') || m.includes('بطة')) {
    return { zone: 'calves', accent: '#06b6d4', label: muscle || 'Calves' };
  }
  if (m.includes('cardio') || m.includes('hiit') || m.includes('كارديو')) {
    return { zone: 'cardio', accent: '#ef4444', label: muscle || 'Cardio' };
  }
  return { zone: 'general', accent: '#00d2ff', label: muscle || 'Full Body' };
}

/**
 * Hevy/Strong-inspired sleek dark SVG anatomical fallback
 * replaces generic stock photos with a consistent, glowing target-muscle silhouette.
 */
const AnatomicalMuscleFallback: React.FC<{ muscle?: string | null; alt: string; className?: string; style?: React.CSSProperties }> = ({
  muscle,
  alt,
  className,
  style,
}) => {
  const { zone, accent, label } = classifyMuscleZone(muscle);
  const dim = 'rgba(148, 163, 184, 0.22)';
  const lit = accent;

  return (
    <div
      className={className}
      title={alt}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: `radial-gradient(circle at 50% 35%, ${accent}22 0%, #070b14 78%)`,
        border: `1px solid ${accent}33`,
        borderRadius: '14px',
        overflow: 'hidden',
        padding: '8px',
        ...style,
      }}
    >
      <svg
        viewBox="0 0 120 140"
        style={{ width: '72%', height: '78%', maxWidth: '100px', maxHeight: '115px', filter: `drop-shadow(0 0 8px ${accent}55)` }}
        aria-hidden="true"
      >
        {/* Head */}
        <circle cx="60" cy="17" r="10" fill={dim} />
        {/* Shoulders */}
        <ellipse cx="36" cy="36" rx="9" ry="7" fill={zone === 'shoulders' || zone === 'general' ? lit : dim} />
        <ellipse cx="84" cy="36" rx="9" ry="7" fill={zone === 'shoulders' || zone === 'general' ? lit : dim} />
        {/* Chest / Back Torso */}
        <path
          d="M42 32 Q60 28 78 32 L75 56 Q60 60 45 56 Z"
          fill={zone === 'chest' || zone === 'back' || zone === 'cardio' || zone === 'general' ? lit : dim}
        />
        {/* Abs / Core */}
        <rect x="47" y="59" width="26" height="22" rx="6" fill={zone === 'abs' || zone === 'cardio' ? lit : dim} />
        {/* Arms */}
        <rect x="23" y="42" width="10" height="34" rx="5" fill={zone === 'arms' ? lit : dim} />
        <rect x="87" y="42" width="10" height="34" rx="5" fill={zone === 'arms' ? lit : dim} />
        {/* Glutes / Hips */}
        <rect x="44" y="83" width="32" height="10" rx="5" fill={zone === 'glutes' || zone === 'legs' ? lit : dim} />
        {/* Quads / Hamstrings */}
        <rect x="44" y="95" width="13" height="23" rx="5" fill={zone === 'legs' || zone === 'cardio' ? lit : dim} />
        <rect x="63" y="95" width="13" height="23" rx="5" fill={zone === 'legs' || zone === 'cardio' ? lit : dim} />
        {/* Calves */}
        <rect x="46" y="120" width="9" height="16" rx="4" fill={zone === 'calves' || zone === 'legs' ? lit : dim} />
        <rect x="65" y="120" width="9" height="16" rx="4" fill={zone === 'calves' || zone === 'legs' ? lit : dim} />
      </svg>
      <span
        style={{
          fontSize: '10px',
          fontWeight: 800,
          color: accent,
          letterSpacing: '0.3px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          maxWidth: '92%',
        }}
      >
        {label}
      </span>
    </div>
  );
};

export const ExerciseImage: React.FC<ExerciseImageProps> = ({
  src,
  step2,
  alt = 'Exercise',
  muscle,
  className = '',
  style = {},
  autoAnimate = true,
  showBadge = false,
}) => {
  const [failed, setFailed] = useState(false);
  const [activeFrame, setActiveFrame] = useState<0 | 1>(0);
  const [isPaused, setIsPaused] = useState(false);
  const [frame0Loaded, setFrame0Loaded] = useState(false);
  const [frame1Loaded, setFrame1Loaded] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Compute 2-Phase Frames from 0.jpg/1.jpg or curated name matching (never Unsplash stock fallback)
  const { frame0, frame1 } = useMemo(() => {
    const cSrc = toCdnUrl(src);
    const cStep2 = toCdnUrl(step2);

    if (cSrc && !cSrc.includes('unsplash.com') && (cSrc.includes('/0.jpg') || cSrc.includes('/1.jpg'))) {
      const f0 = cSrc.includes('/1.jpg') ? cSrc.replace('/1.jpg', '/0.jpg') : cSrc;
      return { frame0: f0, frame1: f0.replace('/0.jpg', '/1.jpg') };
    }

    if (cStep2 && cSrc && cStep2 !== cSrc && !cSrc.includes('unsplash.com')) {
      return { frame0: cSrc, frame1: cStep2 };
    }

    const resolvedByName = resolveExerciseFramesByName(alt);
    if (resolvedByName) {
      return resolvedByName;
    }

    if (cSrc && !cSrc.includes('unsplash.com')) {
      return { frame0: cSrc, frame1: null };
    }

    return { frame0: '', frame1: null };
  }, [src, step2, alt]);

  // Reset error & load state when source changes
  useEffect(() => {
    setFailed(!frame0);
    setFrame0Loaded(Boolean(frame0 && PRELOAD_CACHE.has(frame0)));
    setFrame1Loaded(Boolean(frame1 && PRELOAD_CACHE.has(frame1)));
    setActiveFrame(0);
  }, [frame0, frame1]);

  // Preload frames in parallel with instant memory caching
  useEffect(() => {
    if (!frame0) return;

    if (PRELOAD_CACHE.has(frame0)) {
      setFrame0Loaded(true);
    } else {
      const img0 = new Image();
      img0.src = frame0;
      img0.onload = () => {
        PRELOAD_CACHE.add(frame0);
        if (isMountedRef.current) setFrame0Loaded(true);
      };
    }

    if (frame1) {
      if (PRELOAD_CACHE.has(frame1)) {
        setFrame1Loaded(true);
      } else {
        const img1 = new Image();
        img1.src = frame1;
        img1.onload = () => {
          PRELOAD_CACHE.add(frame1);
          if (isMountedRef.current) setFrame1Loaded(true);
        };
      }
    }
  }, [frame0, frame1]);

  // Smooth Motion Loop (1.2s cadence) with pause support
  useEffect(() => {
    if (!autoAnimate || isPaused || !frame1 || frame1 === frame0 || failed) {
      return;
    }

    const interval = setInterval(() => {
      if (isMountedRef.current) {
        setActiveFrame((prev) => (prev === 0 ? 1 : 0));
      }
    }, 1200);

    return () => clearInterval(interval);
  }, [autoAnimate, isPaused, frame0, frame1, failed]);

  // Sleek Hevy-style SVG Muscle Anatomy fallback whenever image is missing or 404
  if (failed || !frame0) {
    return <AnatomicalMuscleFallback muscle={muscle} alt={alt} className={className} style={style} />;
  }

  const isVideo = frame0.endsWith('.mp4') || frame0.endsWith('.webm') || frame0.includes('/videos/');
  if (isVideo) {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#060a16', borderRadius: '14px', ...style }}>
        <video
          src={frame0}
          autoPlay
          loop
          muted
          playsInline
          onError={() => setFailed(true)}
          className={className}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </div>
    );
  }

  const isGif = frame0.includes('.gif') || frame0.includes('.webp');

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#060a16', borderRadius: '14px', ...style }}>
      {!frame0Loaded && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(90deg, rgba(255,255,255,0.02) 0%, rgba(0,210,255,0.06) 50%, rgba(255,255,255,0.02) 100%)',
            backgroundSize: '200% 100%',
            animation: 'skeletonShimmer 1.5s infinite linear',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Dumbbell size={22} style={{ opacity: 0.25, color: '#00d2ff' }} />
        </div>
      )}

      {/* Frame 0: Starting Position */}
      <img
        src={frame0}
        alt={alt}
        className={className}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        onLoad={() => setFrame0Loaded(true)}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          opacity: activeFrame === 0 || !frame1 || isGif ? 1 : 0,
          transform: activeFrame === 0 ? 'scale(1)' : 'scale(0.985)',
          transition: isGif ? 'none' : 'opacity 0.35s ease-in-out, transform 0.35s ease-in-out',
        }}
      />

      {/* Frame 1: Peak Contraction */}
      {frame1 && !isGif && (
        <img
          src={frame1}
          alt={`${alt} peak contraction`}
          className={className}
          referrerPolicy="no-referrer"
          onLoad={() => setFrame1Loaded(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            opacity: activeFrame === 1 && frame1Loaded ? 1 : 0,
            transform: activeFrame === 1 ? 'scale(1.015)' : 'scale(1)',
            transition: 'opacity 0.35s ease-in-out, transform 0.35s ease-in-out',
          }}
        />
      )}

      {/* Clean Interactive 2-Phase Step Indicator (1 ● — ○ 2) */}
      {showBadge && frame1 && !isGif && frame1Loaded && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsPaused((p) => !p);
          }}
          title={isPaused ? 'Resume motion' : 'Pause motion'}
          style={{
            position: 'absolute',
            bottom: '8px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(5, 7, 16, 0.78)',
            border: '1px solid rgba(255, 255, 255, 0.16)',
            color: '#fff',
            fontSize: '10px',
            fontWeight: 800,
            padding: '4px 10px',
            borderRadius: '999px',
            backdropFilter: 'blur(8px)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          {isPaused ? <Play size={10} color="#10b981" /> : <Pause size={10} color="#00d2ff" />}
          <span style={{ color: activeFrame === 0 ? '#00d2ff' : '#64748b' }}>1 ●</span>
          <span style={{ color: '#475569' }}>—</span>
          <span style={{ color: activeFrame === 1 ? '#10b981' : '#64748b' }}>● 2</span>
        </button>
      )}
    </div>
  );
};
