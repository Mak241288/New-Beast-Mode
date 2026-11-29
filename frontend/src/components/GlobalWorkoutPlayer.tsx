import React, { useState, useEffect, useMemo } from 'react';
import {
  useWorkoutSession,
  WorkoutElapsedTimerText,
  WorkoutRestTimerText,
} from '../context/WorkoutSessionContext';
import { ExerciseImage } from './ExerciseImage';
import { WorkoutCompletionModal } from './WorkoutCompletionModal';
import { PostWorkoutConfettiModal } from './PostWorkoutConfettiModal';
import { SmartExerciseSwapModal } from './SmartExerciseSwapModal';
import { DynamicWarmupModal } from './DynamicWarmupModal';
import { RoutineCardExportModal } from './RoutineCardExportModal';
import { MuscleWikiModal } from './MuscleWikiModal';
import { PlateCalculatorPopover } from './PlateCalculatorPopover';
import { StoryProgressBar } from './StoryProgressBar';
import { getExerciseHistoryAndSuggestion } from '../utils/progressiveOverload';
import { getDailyRecovery, saveDailyRecovery } from '../utils/recoveryTracker';
import { calculateSessionMetrics } from '../utils/workoutMetrics';
import { useWakeLock } from '../hooks/useWakeLock';
import { confirmAction } from '../utils/confirmDialog';
import { 
  Play, 
  Pause, 
  Minimize2, 
  Check, 
  FastForward, 
  Square, 
  Trophy, 
  ChevronRight, 
  ChevronLeft, 
  Plus, 
  Trash2, 
  Timer, 
  Clock,
  Sparkles,
  Share2,
  Droplets,
  RefreshCw,
  Target,
  Volume2,
  VolumeX,
  TrendingUp,
  Zap,
  Activity,
  MoreVertical
} from 'lucide-react';

interface GlobalWorkoutPlayerProps {
  lang?: 'ar' | 'en';
}

export const GlobalWorkoutPlayer: React.FC<GlobalWorkoutPlayerProps> = ({ lang = 'ar' }) => {
  const {
    state,
    minimizePlayer,
    finishCurrentSet,
    updateSetLog,
    addNewSet,
    removeSet,
    skipRest,
    addRestSeconds,
    togglePauseWorkout,
    nextExercise,
    prevExercise,
    selectExercise,
    swapExercise,
    finishWorkoutSession,
    discardSession,
    closeSummaryModal,
  } = useWorkoutSession();

  const isAr = lang === 'ar';
  // Keep phone screen awake automatically while actively exercising in the gym
  useWakeLock(Boolean(state.isPlayerOpen && state.status !== 'idle' && !state.isPaused));
  const [saving, setSaving] = useState(false);
  const [showShareCardModal, setShowShareCardModal] = useState(false);
  const [showDynamicWarmupModal, setShowDynamicWarmupModal] = useState(false);
  const [showRoutineCardModal, setShowRoutineCardModal] = useState(false);
  const [isExpressMode, setIsExpressMode] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [showQuickSwapModal, setShowQuickSwapModal] = useState(false);
  const [showMuscleWiki, setShowMuscleWiki] = useState(false);
  const [showPlateCalc, setShowPlateCalc] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [showRpeColumn, setShowRpeColumn] = useState(false);
  const [waterToast, setWaterToast] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Isometric Hold Timer State
  const [isHolding, setIsHolding] = useState(false);
  const [holdTimerSeconds, setHoldTimerSeconds] = useState(0);

  // Rest chime and sound pack are handled centrally in WorkoutSessionContext on completion

  // Isometric Hold interval
  useEffect(() => {
    let interval: any = null;
    if (isHolding) {
      interval = setInterval(() => {
        setHoldTimerSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isHolding]);

  // 1. Calculate Remaining Sets & Estimated Workout Finish Time
  const remainingSets = useMemo(() => {
    let count = 0;
    Object.values(state.setLogs).forEach((logs) => {
      logs.forEach((s) => {
        if (!s.completed) count++;
      });
    });
    return count;
  }, [state.setLogs]);

  const estimatedFinishTimeStr = useMemo(() => {
    if (remainingSets === 0) return isAr ? 'مكتمل' : 'Done';
    const remainingSecondsTotal = remainingSets * 135; // ~45s work + 90s rest
    const finishDate = new Date(Date.now() + remainingSecondsTotal * 1000);
    return finishDate.toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit' });
  }, [remainingSets, isAr]);

  // 2. 1-Tap Hydration Sip (+200ml) - Unified across whole ecosystem
  const handleQuickWaterSip = () => {
    try {
      const currentRec = getDailyRecovery();
      const updatedRec = {
        ...currentRec,
        waterMl: (currentRec.waterMl || 0) + 200,
      };
      saveDailyRecovery(updatedRec);

      // Backwards-compatible local storage keys & events
      const today = new Date().toISOString().split('T')[0];
      localStorage.setItem(`hydration_log_${today}`, String(updatedRec.waterMl));
      localStorage.setItem('beast_water_today', String(updatedRec.waterMl));
      window.dispatchEvent(new CustomEvent('beast_recovery_updated'));
      window.dispatchEvent(new CustomEvent('beast_water_updated', { detail: { current: updatedRec.waterMl } }));

      setWaterToast(isAr ? '+200 مل ماء 💧 عاش!' : '+200ml Water 💧 Hydrated!');
      setTimeout(() => setWaterToast(null), 2000);
    } catch (err) {
      console.warn('[Hydration] Failed to save water log:', err);
    }
  };

  // 3. Keyboard Spacebar Shortcut to Complete Set OR Skip Rest (Modal-safe)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        const activeTag = (document.activeElement?.tagName || '').toLowerCase();
        if (activeTag !== 'input' && activeTag !== 'textarea' && activeTag !== 'select') {
          // Do not intercept spacebar if any submodal is currently open
          if (showShareCardModal || showDynamicWarmupModal || showRoutineCardModal || showQuickSwapModal || showMuscleWiki) {
            return;
          }

          e.preventDefault();

          // If resting, pressing spacebar skips the rest safely instead of completing the next set!
          if (state.isResting) {
            skipRest();
            return;
          }

          const currentLogs = state.setLogs[state.activeExerciseIndex] || [];
          const currentSet = currentLogs[state.currentSetIndex];
          if (currentSet && !currentSet.completed) {
            finishCurrentSet({ reps: currentSet.reps, weight: currentSet.weight });
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    state.activeExerciseIndex,
    state.currentSetIndex,
    state.setLogs,
    state.isResting,
    finishCurrentSet,
    skipRest,
    showShareCardModal,
    showDynamicWarmupModal,
    showRoutineCardModal,
    showQuickSwapModal,
    showMuscleWiki,
  ]);

  // If summary modal is active
  if (state.showSummaryModal && state.summaryData) {
    const s = state.summaryData;
    return (
      <div
        className="modal-backdrop animated-fade"
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
        }}
      >
        <div
          className="glass-panel"
          style={{
            maxWidth: '520px',
            width: '100%',
            padding: '32px',
            borderRadius: '24px',
            textAlign: 'center',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.8), 0 0 40px rgba(16, 185, 129, 0.2)',
          }}
        >
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '20px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(0, 210, 255, 0.2))',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#10b981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
              boxShadow: '0 0 30px rgba(16, 185, 129, 0.3)',
            }}
          >
            <Trophy size={38} />
          </div>

          <h2 style={{ fontSize: '24px', fontWeight: '900', color: '#fff', margin: '0 0 8px 0' }}>
            {isAr ? 'عاش يا بطل! أنهيت تمرين اليوم ⚡' : 'Awesome Job, Beast! Workout Finished! ⚡'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: '0 0 24px 0' }}>
            {isAr ? `تم تسجيل إنجازك في ${s.dayTitle} بنجاح` : `Successfully logged progress for ${s.dayTitle}`}
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '12px',
              marginBottom: '24px',
            }}
          >
            <div className="glass-panel" style={{ padding: '14px 8px', borderRadius: '16px' }}>
              <div style={{ fontSize: '20px', fontWeight: '900', color: 'var(--primary)' }}>
                {s.durationMinutes} <span style={{ fontSize: '11px' }}>{isAr ? 'دقيقة' : 'min'}</span>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                {isAr ? '⏱️ المدة الكلية' : 'Duration'}
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '14px 8px', borderRadius: '16px' }}>
              <div style={{ fontSize: '20px', fontWeight: '900', color: '#f59e0b' }}>
                {s.totalSetsCompleted}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                {isAr ? '🎯 جولات مكتملة' : 'Sets Completed'}
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '14px 8px', borderRadius: '16px' }}>
              <div style={{ fontSize: '20px', fontWeight: '900', color: '#10b981' }}>
                {s.totalVolumeKg} <span style={{ fontSize: '11px' }}>kg</span>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                {isAr ? '🏋️ إجمالي الحجم' : 'Total Volume'}
              </div>
            </div>
          </div>

          {/* Progressive Overload Auto-Predictor Hint */}
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(0, 210, 255, 0.08))',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              borderRadius: '16px',
              padding: '12px 16px',
              textAlign: isAr ? 'right' : 'left',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <div style={{ padding: '6px', background: 'rgba(16, 185, 129, 0.2)', color: '#10b981', borderRadius: '10px' }}>
              <TrendingUp size={20} />
            </div>
            <div>
              <div style={{ fontSize: '12.5px', fontWeight: 'bold', color: '#10b981' }}>
                {isAr ? '💡 مؤشر الزيادة التدريجية للجلسة القادمة (Progressive Overload):' : '💡 Next Session Progressive Overload Hint:'}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px', lineHeight: 1.4 }}>
                {isAr
                  ? 'أداؤك كان قوياً اليوم! ننصح بإضافة +2.5 كغ على التمارين المركبة أو زيادة +1-2 تكرار في جلستك القادمة لكسر الثبات العضلي.'
                  : 'Great intensity today! We recommend adding +2.5kg to compound lifts or +1-2 reps next session to stimulate continuous hypertrophy.'}
              </div>
            </div>
          </div>

          {/* Social Share Achievement Card Button */}
          <button
            onClick={() => setShowShareCardModal(true)}
            className="secondary-btn"
            style={{
              width: '100%',
              padding: '12px',
              fontSize: '14px',
              fontWeight: 'bold',
              borderRadius: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginBottom: '12px',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: 'var(--primary)',
            }}
          >
            <Share2 size={16} />
            <span>{isAr ? '📸 مشاركة بطاقة الإنجاز (Story / WhatsApp)' : '📸 Share Achievement Card (Story / WhatsApp)'}</span>
          </button>

          <button
            onClick={closeSummaryModal}
            className="glow-btn"
            style={{
              width: '100%',
              padding: '14px',
              fontSize: '15px',
              fontWeight: 'bold',
              borderRadius: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <Sparkles size={18} />
            <span>{isAr ? 'العودة للوحة التحكم 🚀' : 'Back to Dashboard 🚀'}</span>
          </button>

          {/* Render WorkoutCompletionModal if requested */}
          {showShareCardModal && (
            <WorkoutCompletionModal
              isOpen={showShareCardModal}
              onClose={() => setShowShareCardModal(false)}
              lang={lang as any}
              summary={{
                workoutTitle: s.dayTitle,
                durationMinutes: s.durationMinutes,
                completedCount: (s as any).totalExercisesCompleted || (s as any).exercisesCompleted || (state.dayData?.exercises?.length || 5),
                totalExercises: (s as any).totalExercises || (state.dayData?.exercises?.length || 5),
                totalWeightKg: s.totalVolumeKg,
              }}
            />
          )}
        </div>
      </div>
    );
  }

  // If player is not open or session is idle, don't render full player modal
  if (!state.isPlayerOpen || state.status === 'idle' || state.status === 'completed' || !state.dayData) {
    return null;
  }

  const exercises = state.dayData.exercises || [];
  const currentEx = exercises[state.activeExerciseIndex];
  if (!currentEx) return null;

  const exName = isAr ? (currentEx.name_ar || currentEx.name || currentEx.name_en) : (currentEx.name_en || currentEx.name);
  const currentLogs = state.setLogs[state.activeExerciseIndex] || [];
  const activeSet = currentLogs[state.currentSetIndex] || { setNumber: state.currentSetIndex + 1, reps: '10', weight: '20 kg', completed: false };
  const totalExercises = exercises.length;


  const handleFinishWorkout = async () => {
    if (await confirmAction(isAr ? 'هل أنت متأكد من إنهاء وحفظ جلسة التمرين بالكامل؟' : 'Are you sure you want to finish and log this workout?', { danger: false })) {
      setSaving(true);
      try {
        await finishWorkoutSession();
      } finally {
        setSaving(false);
      }
    }
  };

  // Quick Equipment Swap Alternatives
  const quickAlternatives = [
    { titleEn: 'Dumbbell Variant', titleAr: 'بديل بالدمبلز الحر 🏋️', name: `Dumbbell ${currentEx.name_en || 'Variation'}` },
    { titleEn: 'Cable Machine Variant', titleAr: 'بديل بجهاز الكيبل 🔌', name: `Cable ${currentEx.name_en || 'Variation'}` },
    { titleEn: 'Bodyweight / Calisthenics', titleAr: 'بديل بوزن الجسم / مات 🤸', name: `Bodyweight ${currentEx.name_en || 'Variation'}` },
  ];

  const handleApplyAlternative = (altName: string) => {
    swapExercise(state.activeExerciseIndex, {
      name: altName,
      name_en: altName,
      name_ar: altName,
    });
    setShowQuickSwapModal(false);
  };

  // ==========================================
  // VIEW 1: ULTRA-CLEAN GYM/HOME FOCUS COCKPIT
  // ==========================================
  if (isFocusMode) {
    return (
      <div
        className="modal-backdrop animated-fade"
        style={{
          position: 'fixed',
          inset: 0,
          background: '#000000',
          zIndex: 10000,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '24px 20px',
          color: '#fff',
        }}
      >
        {/* Focus Top Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', maxWidth: '800px', margin: '0 auto' }}>
          <button
            onClick={() => setIsFocusMode(false)}
            className="secondary-btn"
            style={{ padding: '8px 16px', fontSize: '13px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Minimize2 size={15} />
            <span>{isAr ? 'الوضع العادي' : 'Exit Focus'}</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            <span style={{ color: '#fff', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>⏱️ <WorkoutElapsedTimerText /></span>
            <span>•</span>
            <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>⏳ {estimatedFinishTimeStr}</span>
          </div>

          <div style={{ fontSize: '12px', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--primary)', padding: '4px 10px', borderRadius: '12px', fontWeight: 'bold' }}>
            {state.activeExerciseIndex + 1} / {totalExercises}
          </div>
        </div>

        {/* Story-Style Segmented Progress Bar */}
        <div style={{ maxWidth: '800px', width: '100%', margin: '0 auto' }}>
          <StoryProgressBar
            exercises={exercises}
            activeExerciseIndex={state.activeExerciseIndex}
            setLogs={state.setLogs}
            onSelectExercise={selectExercise}
          />
        </div>

        {/* Water Toast */}
        {waterToast && (
          <div className="animated-fade" style={{ position: 'fixed', top: '70px', left: '50%', transform: 'translateX(-50%)', background: 'rgba(6, 182, 212, 0.95)', color: '#000', padding: '8px 20px', borderRadius: '30px', fontWeight: '900', fontSize: '14px', zIndex: 10001, boxShadow: '0 0 20px rgba(6, 182, 212, 0.5)' }}>
            {waterToast}
          </div>
        )}

        {/* Focus Center Cockpit */}
        <div style={{ maxWidth: '640px', width: '100%', margin: '0 auto', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center' }}>
          
          {/* Exercise Title */}
          <div>
            <div style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: '800', letterSpacing: '1px', textTransform: 'uppercase' }}>
              🎯 {currentEx.muscle_ar || currentEx.muscle_en || currentEx.targetMuscle || 'TARGET MUSCLE'}
            </div>
            <h1 style={{ fontSize: 'clamp(26px, 6vw, 42px)', fontWeight: '900', margin: '6px 0 0', lineHeight: 1.2, color: '#ffffff' }}>
              {exName}
            </h1>
          </div>

          {/* Active Rest Timer Cockpit if Resting */}
          {state.isResting ? (
            <div className="glass-panel animated-fade" style={{ width: '100%', padding: '30px 20px', borderRadius: '24px', background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(217, 119, 6, 0.08))', border: '2px solid rgba(245, 158, 11, 0.6)', boxShadow: '0 0 40px rgba(245, 158, 11, 0.2)' }}>
              <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                <Timer size={18} />
                <span>{isAr ? 'فترة الراحة بين الجولات ⏳' : 'Rest Countdown ⏳'}</span>
              </div>
              <div className="animated-fade" style={{ fontSize: 'clamp(56px, 12vw, 84px)', fontWeight: '900', fontVariantNumeric: 'tabular-nums', margin: '10px 0', transition: 'color 0.3s ease' }}>
                <WorkoutRestTimerText />
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={() => addRestSeconds(30)}
                  style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.25)', color: '#fff', padding: '10px 18px', borderRadius: '12px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  +30s
                </button>
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  title={soundEnabled ? 'صوت الجرس مفعل' : 'الصوت مكتوم'}
                  style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.25)', color: soundEnabled ? '#10b981' : '#94a3b8', padding: '10px 14px', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                >
                  {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </button>
                <button
                  onClick={handleQuickWaterSip}
                  style={{ background: 'rgba(6, 182, 212, 0.15)', border: '1px solid rgba(6, 182, 212, 0.4)', color: 'var(--secondary)', padding: '10px 18px', borderRadius: '12px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <Droplets size={16} />
                  <span>+200ml 💧</span>
                </button>
                <button
                  onClick={skipRest}
                  style={{ background: '#f59e0b', border: 'none', color: '#000', padding: '10px 22px', borderRadius: '12px', fontSize: '14px', fontWeight: '900', cursor: 'pointer' }}
                >
                  {isAr ? 'تخطي الراحة ⚡' : 'Skip Rest ⚡'}
                </button>
              </div>
            </div>
          ) : (
            /* Active Set Cockpit */
            <div className="glass-panel" style={{ width: '100%', padding: '28px 20px', borderRadius: '24px', border: '2px solid rgba(16, 185, 129, 0.5)', boxShadow: '0 0 40px rgba(16, 185, 129, 0.15)', background: 'linear-gradient(180deg, rgba(16, 185, 129, 0.08), rgba(0,0,0,0.5))' }}>
              <div style={{ fontSize: '15px', color: 'var(--primary)', fontWeight: '900', letterSpacing: '1px' }}>
                {isAr ? `الجولة ${state.currentSetIndex + 1} من ${currentLogs.length}` : `SET ${state.currentSetIndex + 1} OF ${currentLogs.length}`}
              </div>

              {/* Large Weight & Reps Controllers */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', margin: '20px 0' }}>
                <div style={{ padding: '16px', background: 'rgba(0,0,0,0.6)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.12)' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>{isAr ? 'الوزن المرفوع' : 'Weight'}</div>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={activeSet.weight}
                    onChange={(e) => updateSetLog(state.activeExerciseIndex, state.currentSetIndex, { weight: e.target.value })}
                    style={{ width: '100%', background: 'none', border: 'none', color: '#fff', fontSize: '32px', fontWeight: '900', textAlign: 'center', unicodeBidi: 'plaintext' }}
                  />
                </div>
                <div style={{ padding: '16px', background: 'rgba(0,0,0,0.6)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.12)' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>{isAr ? 'التكرار المنجز' : 'Reps'}</div>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={activeSet.reps}
                    onChange={(e) => updateSetLog(state.activeExerciseIndex, state.currentSetIndex, { reps: e.target.value })}
                    style={{ width: '100%', background: 'none', border: 'none', color: '#fff', fontSize: '32px', fontWeight: '900', textAlign: 'center', unicodeBidi: 'plaintext' }}
                  />
                </div>
              </div>

              {/* GIANT 1-TAP COMPLETE BUTTON */}
              <button
                onClick={() => finishCurrentSet({ reps: activeSet.reps, weight: activeSet.weight })}
                className="glow-btn"
                style={{ width: '100%', padding: '20px', fontSize: '18px', fontWeight: '900', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}
              >
                <Check size={24} />
                <span>{isAr ? 'إنهاء الجولة وبدء الراحة (Space) ⚡' : 'COMPLETE SET & REST (Space) ⚡'}</span>
              </button>
            </div>
          )}

        </div>

        {/* Focus Mode Actions & Finish CTA */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', maxWidth: '800px', margin: '0 auto' }}>
          <button
            onClick={handleFinishWorkout}
            disabled={saving}
            className="glow-btn"
            style={{
              width: '100%',
              padding: '14px',
              fontSize: '15px',
              fontWeight: '900',
              borderRadius: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              background: remainingSets === 0 ? 'linear-gradient(135deg, #10b981, #059669)' : 'rgba(16, 185, 129, 0.2)',
              borderColor: '#10b981',
              boxShadow: remainingSets === 0 ? '0 0 25px rgba(16, 185, 129, 0.4)' : undefined,
            }}
          >
            <Trophy size={18} />
            <span>{saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'إنهاء التمرين وحفظ الإنجاز 🏆' : 'Finish & Log Workout 🏆')}</span>
          </button>

          {/* Focus Bottom Navigation */}
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '12px' }}>
            <button
              onClick={prevExercise}
              disabled={state.activeExerciseIndex === 0}
              className="secondary-btn"
              style={{ flex: 1, padding: '12px', fontSize: '13px', borderRadius: '12px', opacity: state.activeExerciseIndex === 0 ? 0.4 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              {isAr ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
              <span>{isAr ? 'التمرين السابق' : 'Previous Ex'}</span>
            </button>
            <button
              onClick={nextExercise}
              disabled={state.activeExerciseIndex >= exercises.length - 1}
              className="secondary-btn"
              style={{ flex: 1, padding: '12px', fontSize: '13px', borderRadius: '12px', opacity: state.activeExerciseIndex >= exercises.length - 1 ? 0.4 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              <span>{isAr ? 'التالي' : 'Next Ex'}</span>
              {isAr ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 2: STANDARD DETAILED WORKOUT PLAYER
  // ==========================================
  return (
    <div
      className="modal-backdrop animated-fade"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.88)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        zIndex: 9998,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '860px',
          maxHeight: '92vh',
          borderRadius: '24px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          border: '1px solid rgba(0, 210, 255, 0.3)',
          boxShadow: '0 25px 70px rgba(0, 0, 0, 0.8), 0 0 40px rgba(0, 210, 255, 0.15)',
        }}
      >
        {/* Top Header Bar */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'rgba(255, 255, 255, 0.02)',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          {/* Day Title & Estimated Finish */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '16px', fontWeight: '900', color: '#fff' }}>
                {state.dayData.title || (isAr ? 'جلسة تدريبية' : 'Workout Session')}
              </span>
              <span
                style={{
                  fontSize: '11px',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'rgba(0, 210, 255, 0.15)',
                  color: 'var(--primary)',
                  fontWeight: 'bold',
                }}
              >
                {isAr ? `تمرين ${state.activeExerciseIndex + 1} من ${totalExercises}` : `Ex ${state.activeExerciseIndex + 1}/${totalExercises}`}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={13} color="var(--primary)" />
                <span style={{ fontVariantNumeric: 'tabular-nums', color: '#fff', fontWeight: 'bold' }}>
                  <WorkoutElapsedTimerText />
                </span>
                {state.isPaused && <span style={{ color: '#f87171' }}>({isAr ? 'مؤقت' : 'Paused'})</span>}
              </span>
              <button
                onClick={togglePauseWorkout}
                style={{
                  background: 'none',
                  border: 'none',
                  color: state.isPaused ? '#10b981' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontSize: '11.5px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px',
                  padding: 0,
                }}
              >
                {state.isPaused ? <Play size={12} /> : <Pause size={12} />}
                <span>{state.isPaused ? (isAr ? 'استئناف' : 'Resume') : (isAr ? 'إيقاف مؤقت' : 'Pause')}</span>
              </button>
              <span>•</span>
              <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>
                ⏳ {isAr ? `انتهاء: ${estimatedFinishTimeStr} (${remainingSets} جولات)` : `Finish: ${estimatedFinishTimeStr} (${remainingSets} sets)`}
              </span>
            </div>
          </div>

          {/* Clean Action Bar: Focus + Minimize + ⋮ More Tools Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', position: 'relative' }}>
            {/* 🎯 Focus Mode Toggle */}
            <button
              type="button"
              onClick={() => setIsFocusMode(true)}
              className="glow-btn"
              style={{
                padding: '7px 12px',
                fontSize: '12px',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                fontWeight: 'bold',
              }}
            >
              <Target size={13} />
              <span>{isAr ? 'تركيز' : 'Focus'}</span>
            </button>

            <button
              type="button"
              onClick={minimizePlayer}
              title={isAr ? 'تصغير والتصفح في الخلفية' : 'Minimize to background'}
              className="secondary-btn"
              style={{
                padding: '7px 10px',
                fontSize: '12px',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                background: 'rgba(255, 255, 255, 0.06)',
              }}
            >
              <Minimize2 size={14} />
            </button>

            <button
              type="button"
              onClick={() => setShowHeaderMenu((v) => !v)}
              aria-label={isAr ? 'خيارات الجلسة' : 'Session options'}
              className="secondary-btn"
              style={{
                width: '34px',
                height: '34px',
                padding: 0,
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: showHeaderMenu ? 'rgba(0, 210, 255, 0.16)' : 'rgba(255, 255, 255, 0.06)',
                borderColor: showHeaderMenu ? 'var(--primary)' : 'var(--border-color)',
              }}
            >
              <MoreVertical size={15} />
            </button>

            {showHeaderMenu && (
              <div
                className="glass-panel animated-fade"
                style={{
                  position: 'absolute',
                  top: '42px',
                  insetInlineEnd: 0,
                  minWidth: '210px',
                  padding: '8px',
                  borderRadius: '14px',
                  background: 'rgba(10, 15, 28, 0.98)',
                  border: '1px solid var(--border-color)',
                  boxShadow: '0 16px 40px rgba(0,0,0,0.75)',
                  zIndex: 50,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <button
                  type="button"
                  onClick={() => { setIsExpressMode(!isExpressMode); setShowHeaderMenu(false); }}
                  className="secondary-btn"
                  style={{ width: '100%', justifyContent: 'flex-start', padding: '8px 10px', fontSize: '12px', border: 'none', background: isExpressMode ? 'rgba(245, 158, 11, 0.16)' : 'transparent', color: '#f59e0b' }}
                >
                  <Zap size={13} />
                  <span>{isExpressMode ? (isAr ? 'إلغاء وضع 30 دقيقة ⚡' : 'Exit 30m Express') : (isAr ? 'وضع سريع 30 دقيقة ⚡' : '30m Express Mode ⚡')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setShowDynamicWarmupModal(true); setShowHeaderMenu(false); }}
                  className="secondary-btn"
                  style={{ width: '100%', justifyContent: 'flex-start', padding: '8px 10px', fontSize: '12px', border: 'none', background: 'transparent', color: '#10b981' }}
                >
                  <span>🤸‍♂️ {isAr ? 'إحماء حركي (3 دقائق)' : '3-Min Warmup'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setShowRoutineCardModal(true); setShowHeaderMenu(false); }}
                  className="secondary-btn"
                  style={{ width: '100%', justifyContent: 'flex-start', padding: '8px 10px', fontSize: '12px', border: 'none', background: 'transparent' }}
                >
                  <span>📷 {isAr ? 'بطاقة التمرين' : 'Routine Card'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setShowHeaderMenu(false); discardSession(); }}
                  className="secondary-btn"
                  style={{ width: '100%', justifyContent: 'flex-start', padding: '8px 10px', fontSize: '12px', border: 'none', background: 'transparent', color: '#ef4444' }}
                >
                  <Square size={12} />
                  <span>{isAr ? 'إلغاء الجلسة نهائياً' : 'Discard Workout'}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Story-Style Segmented Progress Bar */}
        <div style={{ padding: '4px 16px 0' }}>
          <StoryProgressBar
            exercises={exercises}
            activeExerciseIndex={state.activeExerciseIndex}
            setLogs={state.setLogs}
            onSelectExercise={selectExercise}
          />
        </div>

        {/* Water Toast Notification */}
        {waterToast && (
          <div className="animated-fade" style={{ background: 'rgba(6, 182, 212, 0.9)', color: '#000', padding: '6px 16px', textAlign: 'center', fontWeight: 'bold', fontSize: '13px' }}>
            {waterToast}
          </div>
        )}

        {/* Main Content Area: Exercise Details + Sets Logger */}
        <div
          className="workout-player-grid"
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px 20px',
          }}
        >
          {/* Left Column: Visual Demonstration & Pro-Tips */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                position: 'relative',
                height: '200px',
                background: 'rgba(0, 0, 0, 0.5)',
                borderRadius: '16px',
                overflow: 'hidden',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ExerciseImage
                src={currentEx.gif_url || currentEx.image_url || currentEx.videoUrl || currentEx.imageUrl}
                alt={exName}
                muscle={currentEx.muscle_en || currentEx.muscle_ar || currentEx.targetMuscle}
                showBadge={true}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>

            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '800', margin: '0 0 2px 0', color: '#fff' }}>
                {exName}
              </h3>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                🎯 {currentEx.muscle_ar || currentEx.muscle_en || currentEx.targetMuscle || 'عام'} • 🏋️ {currentEx.equipment_ar || currentEx.equipment_en || 'وزن الجسم'}
              </div>

              {/* Compact Calm Tool Strip */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setShowMuscleWiki(true)}
                  style={{
                    background: 'rgba(0, 210, 255, 0.1)',
                    border: '1px solid rgba(0, 210, 255, 0.3)',
                    color: 'var(--primary)',
                    padding: '5px 9px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Activity size={11} />
                  <span>{isAr ? 'دليل الأداء' : 'Form Guide'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPlateCalc(true)}
                  style={{
                    background: 'rgba(16, 185, 129, 0.1)',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    color: '#10b981',
                    padding: '5px 9px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span>🏋️ {isAr ? 'طارات البار' : 'Plates'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowQuickSwapModal(!showQuickSwapModal)}
                  style={{
                    background: 'rgba(139, 92, 246, 0.1)',
                    border: '1px solid rgba(139, 92, 246, 0.3)',
                    color: '#a78bfa',
                    padding: '5px 9px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <RefreshCw size={11} />
                  <span>{isAr ? 'بديل' : 'Swap'}</span>
                </button>

                {/* Show Hold Timer ONLY for isometric/plank exercises */}
                {/plank|hold|wall\s*sit|isometric|بلانك|ثبات/i.test(`${currentEx.name || ''} ${currentEx.name_en || ''}`) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isHolding) {
                        setIsHolding(false);
                        updateSetLog(state.activeExerciseIndex, state.currentSetIndex, { reps: `${holdTimerSeconds}s` });
                      } else {
                        setHoldTimerSeconds(0);
                        setIsHolding(true);
                      }
                    }}
                    style={{
                      background: isHolding ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.15)',
                      border: isHolding ? '1px solid #ef4444' : '1px solid rgba(16, 185, 129, 0.4)',
                      color: isHolding ? '#ef4444' : '#10b981',
                      padding: '5px 9px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Timer size={11} />
                    <span>{isHolding ? `${isAr ? 'إيقاف' : 'Stop'}: ${holdTimerSeconds}s` : (isAr ? 'مؤقت الثبات' : 'Hold Timer')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Swap Options Dropdown */}
            {showQuickSwapModal && (
              <div className="glass-panel animated-fade" style={{ padding: '12px', borderRadius: '12px', background: 'rgba(0,0,0,0.7)', border: '1px solid rgba(139, 92, 246, 0.3)' }}>
                <div style={{ fontSize: '11.5px', fontWeight: 'bold', color: '#8b5cf6', marginBottom: '6px' }}>
                  {isAr ? 'اختر بديلاً فورياً للجهاز المشغول:' : 'Swap busy equipment instantly:'}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {quickAlternatives.map((alt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleApplyAlternative(alt.name)}
                      style={{ padding: '6px 10px', fontSize: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px', textAlign: isAr ? 'right' : 'left', cursor: 'pointer' }}
                    >
                      {isAr ? alt.titleAr : alt.titleEn}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Pro Tip Cue */}
            {currentEx.exerciseTips && (
              <div
                style={{
                  background: 'rgba(0, 210, 255, 0.05)',
                  border: '1px solid rgba(0, 210, 255, 0.2)',
                  borderRadius: '12px',
                  padding: '10px 12px',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.5,
                }}
              >
                💡 <strong style={{ color: 'var(--primary)' }}>{isAr ? 'نصيحة الأداء:' : 'Pro Tip:'}</strong> {currentEx.exerciseTips}
              </div>
            )}
          </div>

          {/* Right Column: Sets Logger Table */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Progressive Overload Goal Badge */}
            {currentEx && (() => {
              const hist = getExerciseHistoryAndSuggestion(currentEx.name || currentEx.name_en, currentEx.weight, currentEx.reps);
              return (
                <div style={{
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(6, 182, 212, 0.08))',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  borderRadius: '12px',
                  padding: '8px 14px',
                  fontSize: '12.5px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  color: '#10b981'
                }}>
                  <span>🦍 {isAr ? `آخر أداء مسجل: ${hist.lastWeight} × ${hist.lastReps}` : `Last Lift: ${hist.lastWeight} × ${hist.lastReps}`}</span>
                  <span style={{ fontSize: '11.5px', background: 'rgba(16, 185, 129, 0.25)', padding: '2px 8px', borderRadius: '6px', fontWeight: 'bold' }}>
                    {isAr ? `الهدف: ${hist.suggestedWeight} 🚀` : `Goal: ${hist.suggestedWeight} 🚀`}
                  </span>
                </div>
              );
            })()}

            {/* Rest Timer Overlay Banner if Resting */}
            {state.isResting && (
              <div
                className={`animated-fade ${state.restRemainingSeconds <= 5 && state.restRemainingSeconds > 0 ? 'timer-critical-pulse' : ''}`}
                style={{
                  background: state.restRemainingSeconds <= 5 && state.restRemainingSeconds > 0
                    ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.25), rgba(185, 28, 28, 0.15))'
                    : 'linear-gradient(135deg, rgba(245, 158, 11, 0.18), rgba(217, 119, 6, 0.08))',
                  border: state.restRemainingSeconds <= 5 && state.restRemainingSeconds > 0
                    ? '1px solid rgba(239, 68, 68, 0.7)'
                    : '1px solid rgba(245, 158, 11, 0.4)',
                  borderRadius: '16px',
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                  boxShadow: '0 8px 24px rgba(245, 158, 11, 0.15)',
                  transition: 'all 0.3s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Timer size={24} color="#f59e0b" style={{ animation: 'pulse 1.5s infinite' }} />
                  <div>
                    <div style={{ fontSize: '12px', color: '#f59e0b', fontWeight: 'bold' }}>
                      {isAr ? 'فترة راحة بين الجولات ⏳' : 'Resting Between Sets ⏳'}
                    </div>
                    <div className="animated-fade" style={{ fontSize: '24px', fontWeight: '900', fontVariantNumeric: 'tabular-nums', transition: 'color 0.3s ease' }}>
                      <WorkoutRestTimerText />
                    </div>
                  </div>
                </div>

                {/* Streamlined Rest Actions: +30s, Skip, Mute & Quick Water Icon */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => addRestSeconds(30)}
                    style={{
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      color: '#fff',
                      padding: '7px 11px',
                      borderRadius: '9px',
                      fontSize: '12px',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                    }}
                  >
                    +30s
                  </button>

                  <button
                    type="button"
                    onClick={skipRest}
                    style={{
                      background: 'rgba(245, 158, 11, 0.22)',
                      border: '1px solid rgba(245, 158, 11, 0.45)',
                      color: '#f59e0b',
                      padding: '7px 13px',
                      borderRadius: '9px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <FastForward size={14} />
                    <span>{isAr ? 'تخطي' : 'Skip'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSoundEnabled(!soundEnabled)}
                    title={soundEnabled ? 'صوت الجرس مفعل' : 'الصوت مكتوم'}
                    style={{
                      background: 'rgba(255, 255, 255, 0.06)',
                      border: '1px solid rgba(255, 255, 255, 0.14)',
                      color: soundEnabled ? '#10b981' : '#94a3b8',
                      padding: '7px 8px',
                      borderRadius: '9px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                  </button>

                  <button
                    type="button"
                    onClick={handleQuickWaterSip}
                    title={isAr ? '+200مل ماء' : '+200ml water'}
                    style={{
                      background: 'rgba(6, 182, 212, 0.12)',
                      border: '1px solid rgba(6, 182, 212, 0.3)',
                      color: 'var(--secondary)',
                      padding: '7px 8px',
                      borderRadius: '9px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <Droplets size={14} />
                  </button>
                </div>
              </div>
            )}

            {/* Sets Table */}
            <div style={{ overflowX: 'auto', width: '100%', WebkitOverflowScrolling: 'touch' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', tableLayout: 'fixed' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)', color: 'var(--text-secondary)', textAlign: 'center' }}>
                    <th style={{ padding: '8px 4px', width: '42px', textAlign: 'center' }}>{isAr ? 'جولة' : 'Set'}</th>
                    <th style={{ padding: '8px 4px', width: showRpeColumn ? '30%' : '38%', textAlign: 'center' }}>{isAr ? 'الوزن' : 'Weight'}</th>
                    <th style={{ padding: '8px 4px', width: showRpeColumn ? '28%' : '36%', textAlign: 'center' }}>{isAr ? 'التكرار' : 'Reps'}</th>
                    {showRpeColumn && (
                      <th style={{ padding: '8px 4px', width: '64px', textAlign: 'center' }}>RPE</th>
                    )}
                    <th style={{ padding: '8px 4px', width: '48px', textAlign: 'center' }}>{isAr ? 'تم' : 'Done'}</th>
                    <th style={{ padding: '8px 2px', width: '30px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {currentLogs.map((setLog, sIdx) => {
                    const isTargetSet = sIdx === state.currentSetIndex;
                    const isBw = setLog.weight === 'Bodyweight' || setLog.weight === 'وزن الجسم' || setLog.weight === 'BW';
                    const displayWeight = isBw ? '' : setLog.weight;

                    return (
                      <tr
                        key={sIdx}
                        style={{
                          borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                          background: setLog.completed
                            ? 'rgba(16, 185, 129, 0.06)'
                            : (isTargetSet ? 'rgba(0, 210, 255, 0.06)' : 'transparent'),
                          transition: 'background 0.2s ease',
                        }}
                      >
                        <td style={{ padding: '10px 4px', textAlign: 'center', fontWeight: 'bold', color: isTargetSet ? 'var(--primary)' : '#fff', fontSize: '13.5px' }}>
                          {setLog.setNumber}
                        </td>

                        <td style={{ padding: '6px 3px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <button
                              type="button"
                              onClick={() => {
                                const currentNum = parseFloat(String(displayWeight).replace(/[^0-9.]/g, '')) || 0;
                                const nextNum = Math.max(0, currentNum - 2.5);
                                updateSetLog(state.activeExerciseIndex, sIdx, { weight: nextNum === 0 ? 'Bodyweight' : `${nextNum}kg` });
                              }}
                              style={{ width: '22px', height: '32px', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', fontSize: '14px', cursor: 'pointer', padding: 0 }}
                            >-</button>
                            <input
                              type="text"
                              inputMode="decimal"
                              dir="ltr"
                              value={displayWeight}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateSetLog(state.activeExerciseIndex, sIdx, { weight: val.trim() === '' ? 'Bodyweight' : val });
                              }}
                              placeholder={isAr ? 'وزن الجسم' : 'Bodyweight'}
                              aria-label={isAr ? `وزن الجولة ${setLog.setNumber}` : `Weight for set ${setLog.setNumber}`}
                              style={{
                                width: '100%',
                                minWidth: '55px',
                                padding: '8px 2px',
                                textAlign: 'center',
                                background: 'rgba(0, 0, 0, 0.4)',
                                border: isTargetSet ? '1px solid var(--primary)' : '1px solid rgba(255, 255, 255, 0.15)',
                                borderRadius: '8px',
                                color: '#fff',
                                fontSize: '12px',
                                fontWeight: '600',
                                unicodeBidi: 'plaintext',
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const currentNum = parseFloat(String(displayWeight).replace(/[^0-9.]/g, '')) || 0;
                                const nextNum = currentNum + 2.5;
                                updateSetLog(state.activeExerciseIndex, sIdx, { weight: `${nextNum}kg` });
                              }}
                              style={{ width: '22px', height: '32px', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', fontSize: '14px', cursor: 'pointer', padding: 0 }}
                            >+</button>
                          </div>
                        </td>

                        <td style={{ padding: '6px 3px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <button
                              type="button"
                              onClick={() => {
                                const currentReps = parseInt(String(setLog.reps).replace(/[^0-9]/g, '')) || 10;
                                const nextReps = Math.max(1, currentReps - 1);
                                updateSetLog(state.activeExerciseIndex, sIdx, { reps: String(nextReps) });
                              }}
                              style={{ width: '20px', height: '32px', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', fontSize: '13px', cursor: 'pointer', padding: 0 }}
                            >-</button>
                            <input
                              type="text"
                              inputMode="numeric"
                              dir="ltr"
                              value={setLog.reps}
                              onChange={(e) => updateSetLog(state.activeExerciseIndex, sIdx, { reps: e.target.value })}
                              placeholder="10-12"
                              aria-label={isAr ? `تكرار الجولة ${setLog.setNumber}` : `Reps for set ${setLog.setNumber}`}
                              style={{
                                width: '100%',
                                minWidth: '45px',
                                padding: '8px 2px',
                                textAlign: 'center',
                                background: 'rgba(0, 0, 0, 0.4)',
                                border: isTargetSet ? '1px solid var(--primary)' : '1px solid rgba(255, 255, 255, 0.15)',
                                borderRadius: '8px',
                                color: '#fff',
                                fontSize: '12px',
                                fontWeight: '600',
                                unicodeBidi: 'plaintext',
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const currentReps = parseInt(String(setLog.reps).replace(/[^0-9]/g, '')) || 10;
                                const nextReps = currentReps + 1;
                                updateSetLog(state.activeExerciseIndex, sIdx, { reps: String(nextReps) });
                              }}
                              style={{ width: '20px', height: '32px', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', fontSize: '13px', cursor: 'pointer', padding: 0 }}
                            >+</button>
                          </div>
                        </td>

                        {showRpeColumn && (
                          <td style={{ padding: '6px 3px' }}>
                            <select
                              value={setLog.rpe || ''}
                              onChange={(e) => updateSetLog(state.activeExerciseIndex, sIdx, { rpe: e.target.value ? Number(e.target.value) : undefined })}
                              aria-label={isAr ? `مقياس الجهد RPE للجولة ${setLog.setNumber}` : `RPE for set ${setLog.setNumber}`}
                              style={{
                                width: '100%',
                                padding: '7px 2px',
                                textAlign: 'center',
                                background: 'rgba(0, 0, 0, 0.4)',
                                border: '1px solid rgba(255, 255, 255, 0.15)',
                                borderRadius: '8px',
                                color: setLog.rpe && setLog.rpe >= 9 ? '#ef4444' : setLog.rpe && setLog.rpe >= 7 ? '#f59e0b' : 'var(--primary)',
                                fontSize: '11.5px',
                                fontWeight: 'bold',
                              }}
                            >
                              <option value="">RPE</option>
                              <option value="6">6 (@4 RIR)</option>
                              <option value="7">7 (@3 RIR)</option>
                              <option value="8">8 (@2 RIR)</option>
                              <option value="9">9 (@1 RIR)</option>
                              <option value="10">10 (Max 🔥)</option>
                            </select>
                          </td>
                        )}

                        <td style={{ padding: '6px 2px', textAlign: 'center' }}>
                          <button
                            onClick={() => {
                              if (!setLog.completed) {
                                finishCurrentSet({ reps: setLog.reps, weight: setLog.weight, targetSetIndex: sIdx } as any);
                              } else {
                                updateSetLog(state.activeExerciseIndex, sIdx, { completed: false });
                              }
                            }}
                            aria-label={isAr ? `إتمام الجولة ${setLog.setNumber}` : `Complete set ${setLog.setNumber}`}
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '10px',
                              border: 'none',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: setLog.completed
                                ? 'linear-gradient(135deg, #10b981, #059669)'
                                : 'rgba(255, 255, 255, 0.1)',
                              color: '#fff',
                              boxShadow: setLog.completed ? '0 0 12px rgba(16, 185, 129, 0.4)' : 'none',
                              transition: 'all 0.2s ease',
                            }}
                          >
                            <Check size={18} />
                          </button>
                        </td>

                        <td style={{ padding: '6px', textAlign: 'center' }}>
                          {currentLogs.length > 1 && (
                            <button
                              onClick={() => removeSet(state.activeExerciseIndex, sIdx)}
                              style={{ background: 'none', border: 'none', color: 'rgba(239, 68, 68, 0.6)', cursor: 'pointer', padding: '4px' }}
                              title={isAr ? 'حذف الجولة' : 'Delete Set'}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Add Set + Optional RPE Column Toggle */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => addNewSet(state.activeExerciseIndex)}
                className="secondary-btn"
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '12px',
                  fontSize: '13px',
                  fontWeight: 'bold',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  background: 'rgba(255, 255, 255, 0.04)',
                }}
              >
                <Plus size={15} />
                <span>{isAr ? 'إضافة جولة (+)' : 'Add Set (+)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowRpeColumn((v) => !v)}
                className="secondary-btn"
                title={isAr ? 'إظهار/إخفاء عمود شدة التمرين RPE' : 'Toggle RPE intensity column'}
                style={{
                  padding: '10px 12px',
                  borderRadius: '12px',
                  fontSize: '11.5px',
                  fontWeight: 800,
                  borderColor: showRpeColumn ? 'var(--primary)' : 'var(--border-color)',
                  color: showRpeColumn ? 'var(--primary)' : 'var(--text-secondary)',
                  background: showRpeColumn ? 'rgba(0, 210, 255, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                }}
              >
                {showRpeColumn ? 'RPE ✓' : '+ RPE'}
              </button>
            </div>
          </div>
        </div>

        {/* Footer Navigation & Finish Actions */}
        <div
          style={{
            padding: '16px 20px',
            borderTop: '1px solid var(--border-color)',
            background: 'rgba(0, 0, 0, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={prevExercise}
              disabled={state.activeExerciseIndex === 0}
              className="secondary-btn"
              style={{ padding: '10px 16px', fontSize: '13px', borderRadius: '12px', opacity: state.activeExerciseIndex === 0 ? 0.5 : 1, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              {isAr ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
              <span>{isAr ? 'السابق' : 'Previous'}</span>
            </button>

            <button
              onClick={nextExercise}
              disabled={state.activeExerciseIndex >= exercises.length - 1}
              className="secondary-btn"
              style={{ padding: '10px 16px', fontSize: '13px', borderRadius: '12px', opacity: state.activeExerciseIndex >= exercises.length - 1 ? 0.5 : 1, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <span>{isAr ? 'التالي' : 'Next'}</span>
              {isAr ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>
          </div>

          <button
            onClick={handleFinishWorkout}
            disabled={saving}
            className="glow-btn"
            style={{
              padding: '12px 24px',
              fontSize: '14px',
              fontWeight: '900',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Trophy size={18} />
            <span>{saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'إنهاء التمرين وحفظ الإنجاز 🏆' : 'Finish & Log Workout 🏆')}</span>
          </button>
        </div>
      </div>

      {/* Dynamic 3-Min Mobility Warmup Modal */}
      <DynamicWarmupModal
        isOpen={showDynamicWarmupModal}
        lang={lang as any}
        focusArea={state.dayData?.focusArea || ''}
        onClose={() => setShowDynamicWarmupModal(false)}
      />

      {/* Routine Card Export Modal */}
      <RoutineCardExportModal
        isOpen={showRoutineCardModal}
        lang={lang as any}
        planTitle={state.dayData?.planTitle || (isAr ? 'جلسة تدريب الوحش' : 'BeastMode Routine')}
        dayTitle={state.dayData?.title || (isAr ? 'اليوم التدريبي' : 'Training Day')}
        dayIndex={state.dayData?.dayIndex || 1}
        focusArea={state.dayData?.focusArea || ''}
        exercises={exercises.map((e: any) => ({
          name: isAr ? (e.name_ar || e.name || e.name_en) : (e.name_en || e.name),
          sets: e.sets || 3,
          reps: e.reps || '8-12',
          targetMuscle: isAr ? (e.muscle_ar || e.targetMuscle) : (e.muscle_en || e.targetMuscle),
        }))}
        onClose={() => setShowRoutineCardModal(false)}
      />

      {/* 🎉 Post-Workout Celebration Confetti HUD */}
      {state.showSummaryModal && (() => {
        const liveMetrics = calculateSessionMetrics(state.setLogs, state.totalElapsedSeconds);
        return (
          <PostWorkoutConfettiModal
            isOpen={state.showSummaryModal}
            onClose={closeSummaryModal}
            lang={lang as any}
            summary={{
              workoutTitle: state.dayData?.title || (isAr ? 'جلسة التدريب' : 'Workout Session'),
              totalVolumeKg: liveMetrics.totalVolumeKg,
              caloriesBurned: liveMetrics.caloriesBurned,
              durationMinutes: liveMetrics.durationMinutes,
              exercisesCompleted: exercises.length,
              setsCompleted: liveMetrics.completedSets,
              streakDays: 1,
            }}
          />
        );
      })()}

      {/* 🔀 Busy Gym Smart Swap Drawer */}
      {showQuickSwapModal && (
        <SmartExerciseSwapModal
          isOpen={showQuickSwapModal}
          onClose={() => setShowQuickSwapModal(false)}
          currentExerciseName={exName}
          targetMuscle={currentEx.muscle_en || currentEx.targetMuscle || 'Chest'}
          onSwap={(newEx) => {
            swapExercise(state.activeExerciseIndex, newEx);
          }}
          lang={lang as any}
        />
      )}

      {/* 💡 MuscleWiki Detailed Anatomy & Technique Modal */}
      {showMuscleWiki && (
        <MuscleWikiModal
          exercise={{
            ...currentEx,
            name: exName,
            name_en: currentEx.name_en || currentEx.name,
            name_ar: currentEx.name_ar || currentEx.name,
            targetMuscle: currentEx.muscle_en || currentEx.targetMuscle,
            muscle_en: currentEx.muscle_en || currentEx.targetMuscle,
            muscle_ar: currentEx.muscle_ar || currentEx.targetMuscle,
            equipment_en: currentEx.equipment_en,
            equipment_ar: currentEx.equipment_ar,
            gif_url: currentEx.gif_url || currentEx.image_url || currentEx.imageUrl || currentEx.videoUrl,
            image_url: currentEx.image_url || currentEx.imageUrl,
            instructions_ar: currentEx.instructions_ar || currentEx.description_ar,
            instructions_en: currentEx.instructions_en || currentEx.description_en,
            common_mistakes_ar: currentEx.common_mistakes_ar,
            common_mistakes_en: currentEx.common_mistakes_en,
            youtube_url: currentEx.youtube_url || currentEx.video_url || currentEx.videoUrl,
          }}
          lang={lang as any}
          onClose={() => setShowMuscleWiki(false)}
        />
      )}

      {/* 🏋️ Olympic Barbell Plate Calculator Popover */}
      {showPlateCalc && (
        <PlateCalculatorPopover
          isOpen={showPlateCalc}
          onClose={() => setShowPlateCalc(false)}
          initialWeight={activeSet?.weight || currentEx?.weight}
          lang={lang}
        />
      )}
    </div>
  );
};
