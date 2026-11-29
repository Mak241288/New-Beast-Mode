import React, { useState, useEffect, useMemo, useRef } from 'react';
import { toast } from '../utils/toast';
import { api, getCurrentUser } from '../services/api';
import { Timer, Award, Flame, Dumbbell, CheckCircle2, ChevronRight, ChevronDown, ChevronUp, MoreVertical, Play, Calendar, Info, Utensils, Droplets, Camera, RefreshCw } from 'lucide-react';
import { translations } from '../utils/translations';
import { MuscleWikiModal } from '../components/MuscleWikiModal';
import { SmartNutritionModal } from '../components/SmartNutritionModal';
import { RecoveryTrackerModal } from '../components/RecoveryTrackerModal';
import { TransformationGalleryModal } from '../components/TransformationGalleryModal';
import { RoutineCardExportModal } from '../components/RoutineCardExportModal';
import { DynamicWarmupModal } from '../components/DynamicWarmupModal';
import { InteractiveBodyMap } from '../components/InteractiveBodyMap';
import { WeeklyStreakBar } from '../components/WeeklyStreakBar';
import { LiveHydrationWidget } from '../components/LiveHydrationWidget';
import { calculateNutrition } from '../utils/nutritionCalculator';
import { cacheStore } from '../utils/cacheStore';
import { useWorkoutSession } from '../context/WorkoutSessionContext';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { preloadWorkoutImages } from '../utils/imagePreloader';

interface DashboardProps {
  lang: 'ar' | 'en';
  onNavigate: (view: string) => void;
  user?: any;
}

export const Dashboard: React.FC<DashboardProps> = ({ lang, onNavigate, user }) => {
  const t = translations[lang] || translations.ar;
  const { startSession, maximizePlayer, finishWorkoutSession, state: sessionState } = useWorkoutSession();
  const [currentUser, setCurrentUser] = useState<any>(user || null);
  const [activePlan, setActivePlan] = useState<any>(() => cacheStore.get('active_plan'));
  const [profile, setProfile] = useState<any>(() => cacheStore.get('user_profile'));
  const [stats, setStats] = useState<any>(() => cacheStore.get('user_stats'));
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(1);
  const [loading, setLoading] = useState(() => !cacheStore.get('user_profile') && !cacheStore.get('active_plan'));
  const [regenerating, setRegenerating] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [wikiExercise, setWikiExercise] = useState<any | null>(null);
  const [showNutritionModal, setShowNutritionModal] = useState(false);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [showRoutineCardModal, setShowRoutineCardModal] = useState(false);
  const [showDynamicWarmupModal, setShowDynamicWarmupModal] = useState(false);
  const [showBodyMap, setShowBodyMap] = useState(false);
  const [selectedBodyMuscle, setSelectedBodyMuscle] = useState('ALL');

  // Infinite fetch loop guards and circuit breaker concurrency control
  const isFetchingRef = useRef(false);
  const lastFetchedUserIdRef = useRef<string | null>(null);
  const isMountedRef = useRef(true);

  // Weekly Check-in States
  const [checkInDue, setCheckInDue] = useState(false);
  const [showTodayToolsMenu, setShowTodayToolsMenu] = useState(false);
  const [showTodayExercisePreview, setShowTodayExercisePreview] = useState(false);
  const [latestCheckIn, setLatestCheckIn] = useState<any>(null);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [checkInFeel, setCheckInFeel] = useState<'EASY' | 'NORMAL' | 'HARD'>('NORMAL');
  const [checkInCompleted, setCheckInCompleted] = useState<'YES' | 'MOSTLY' | 'NO'>('YES');
  const [checkInPain, setCheckInPain] = useState('');
  const [submittingCheckIn, setSubmittingCheckIn] = useState(false);
  const [, setHasStartedWorkouts] = useState(false);
  const [, setDaysRemaining] = useState(0);

  // Real-time Today Workout Completion State
  const [todayCompletedLocally, setTodayCompletedLocally] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('beast_completed_workout_dates');
      const dates = raw ? JSON.parse(raw) : [];
      const todayStr = new Date().toISOString().split('T')[0];
      return dates.includes(todayStr);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleCompleted = () => {
      setTodayCompletedLocally(true);
      api.getWorkoutStats().then(s => setStats(s)).catch(() => null);
    };
    const handleStatsUpdated = (e: any) => {
      if (e?.detail) setStats(e.detail);
    };
    window.addEventListener('beast_workout_completed', handleCompleted);
    window.addEventListener('beast_stats_updated', handleStatsUpdated);
    window.addEventListener('storage', handleCompleted);
    return () => {
      window.removeEventListener('beast_workout_completed', handleCompleted);
      window.removeEventListener('beast_stats_updated', handleStatsUpdated);
      window.removeEventListener('storage', handleCompleted);
    };
  }, []);

  const handleGeneratePlan = async () => {
    const isComplete = profile && profile.fitnessGoal && profile.fitnessLevel && profile.daysPerWeek;
    if (!isComplete) {
      setProfileError(lang === 'en' ? 'Please complete your profile first.' : 'يرجى إكمال ملفك الشخصي أولاً.');
      return;
    }

    setProfileError('');
    setRegenerating(true);
    setLoadingMessage(lang === 'en' ? 'Building your personalized plan...' : 'جاري بناء جدولك الرياضي المخصص...');
    try {
      await api.generatePlan({
        durationWeeks: 4,
        startDate: new Date(),
        workoutLocation: profile.workoutLocation || 'GYM',
        equipment: profile.equipment ? profile.equipment.split(',') : [],
        level: profile.fitnessLevel,
        goal: profile.fitnessGoal,
        daysPerWeek: parseInt(profile.daysPerWeek) || 4,
        lang,
      });
      onNavigate('myplan');
    } catch (err: any) {
      toast.show(err.message || (lang === 'en' ? 'Failed to generate plan.' : 'فشل توليد الخطة الرياضية.'));
    } finally {
      setRegenerating(false);
    }
  };

  const fetchDashboardData = async (targetUser?: any) => {
    const activeUser = targetUser || currentUser || user;
    if (!activeUser || !activeUser.id || isFetchingRef.current || lastFetchedUserIdRef.current === String(activeUser.id)) {
      return;
    }

    if (activeUser.id === 'guest') {
      const localPlan = cacheStore.get('active_plan');
      const localProfile = cacheStore.get('user_profile');
      const localStats = cacheStore.get('user_stats');
      if (localPlan) setActivePlan(localPlan);
      if (localProfile) setProfile(localProfile);
      if (localStats) setStats(localStats);
      lastFetchedUserIdRef.current = 'guest';
      if (isMountedRef.current) setLoading(false);
      return;
    }

    isFetchingRef.current = true;

    // Only show full loading spinner if no cached data exists at all
    if (!cacheStore.get('active_plan') && !cacheStore.get('user_profile')) {
      if (isMountedRef.current) setLoading(true);
    }
    try {
      // Fetch profile, plan, stats, and check-in status in parallel (Fast Concurrent Load)
      const [profRes, planRes, statsRes, checkInRes] = await Promise.allSettled([
        api.getProfile(),
        api.getActivePlan(),
        api.getWorkoutStats(),
        api.getCheckInStatus(),
      ]);

      if (!isMountedRef.current) return;

      // 1. Process Profile
      if (profRes.status === 'fulfilled' && profRes.value) {
        setProfile(profRes.value);
        cacheStore.set('user_profile', profRes.value);
      }

      // 2. Process Plan
      if (planRes.status === 'fulfilled' && planRes.value) {
        const plan = planRes.value;
        setActivePlan(plan);
        cacheStore.set('active_plan', plan);
        if (plan.dayWorkouts && plan.dayWorkouts.length > 0) {
          const today = new Date();
          const todayDayIndex = today.getDay() + 1; // 0 = Sunday (Day 1), 1 = Monday (Day 2) ... 6 = Saturday (Day 7)
          setSelectedDayIndex(todayDayIndex >= 1 && todayDayIndex <= 7 ? todayDayIndex : 1);
        }
      }

      // 3. Process Stats
      if (statsRes.status === 'fulfilled' && statsRes.value) {
        setStats(statsRes.value);
        cacheStore.set('user_stats', statsRes.value);
      }

      // 4. Process Check-in Status
      if (checkInRes.status === 'fulfilled' && checkInRes.value) {
        const status = checkInRes.value;
        setCheckInDue(!!status.due);
        setLatestCheckIn(status.latestCheckIn);
        setHasStartedWorkouts(!!status.hasStartedWorkouts);
        setDaysRemaining(status.daysRemaining || 0);
      }

      lastFetchedUserIdRef.current = String(activeUser.id);
    } catch (err: any) {
      console.warn('[Dashboard] Fetch dashboard data exception:', err);
    } finally {
      isFetchingRef.current = false;
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    if (!user) {
      getCurrentUser().then((u: any) => {
        if (isMountedRef.current) {
          setCurrentUser(u || { id: 'guest' });
        }
      });
    } else {
      setCurrentUser(user);
    }
  }, [user]);

  useEffect(() => {
    isMountedRef.current = true;
    if (currentUser?.id && !isFetchingRef.current && lastFetchedUserIdRef.current !== String(currentUser.id)) {
      fetchDashboardData(currentUser);
    }
    const handleCloudSync = () => {
      lastFetchedUserIdRef.current = null;
      if (currentUser?.id) {
        fetchDashboardData(currentUser);
      }
    };
    const handlePlanChanged = (e: any) => {
      if (e.detail?.activePlan && isMountedRef.current) {
        setActivePlan(e.detail.activePlan);
      }
    };
    window.addEventListener('beast_plan_changed', handlePlanChanged);
    window.addEventListener('beast_cloud_synced', handleCloudSync);
    return () => {
      isMountedRef.current = false;
      window.removeEventListener('beast_plan_changed', handlePlanChanged);
      window.removeEventListener('beast_cloud_synced', handleCloudSync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const handleSubmitCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingCheckIn(true);
    try {
      const res = await api.submitCheckIn({
        workoutFeel: checkInFeel,
        sessionsCompleted: checkInCompleted,
        painNotes: checkInPain,
        lang
      });
      if (res.success) {
        toast.show(lang === 'en' 
          ? 'Check-in submitted successfully! Your recommendation is ready on the dashboard.'
          : 'تم إرسال التقييم بنجاح! اقتراح الكوتش جاهز الآن على لوحة التحكم.'
        );
        setShowCheckInModal(false);
        setCheckInDue(false);
        setLatestCheckIn(res.checkIn);
        setDaysRemaining(7);
        setHasStartedWorkouts(true);
        setCheckInPain('');
      }
    } catch {
      toast.show(lang === 'en' ? 'Failed to submit check-in.' : 'فشل إرسال التقييم الأسبوعي.');
    } finally {
      setSubmittingCheckIn(false);
    }
  };

  const handleApplySuggestions = async () => {
    setSubmittingCheckIn(true);
    try {
      const res = await api.applyCheckInSuggestions();
      if (res.success) {
        toast.show(res.message);
        // Reload dashboard details
        fetchDashboardData();
      }
    } catch {
      toast.show(lang === 'en' ? 'Failed to apply suggestions.' : 'فشل تطبيق التعديلات.');
    } finally {
      setSubmittingCheckIn(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Active Plan and profile fetching and handling logic

  const handleLocationToggle = async (newLoc: 'GYM' | 'HOME') => {
    setRegenerating(true);
    try {
      // 1. Update Profile Location
      const updatedProfile = { ...profile, workoutLocation: newLoc };
      await api.updateProfile(updatedProfile);
      setProfile(updatedProfile);

      // 2. Regenerate Workout Plan
      await api.generatePlan({
        durationWeeks: 4,
        startDate: new Date(),
        workoutLocation: newLoc,
        equipment: newLoc === 'HOME' 
          ? ['dumbbells', 'bands'] 
          : (profile?.equipment ? profile.equipment.split(',') : []),
        level: profile?.fitnessLevel || 'intermediate',
        goal: profile?.fitnessGoal || 'HYPERTROPHY',
        restDays: [5, 7],
        daysPerWeek: 5,
        lang,
      });

      // 3. Reload Plan
      const newPlan = await api.getActivePlan();
      setActivePlan(newPlan);
      setSelectedDayIndex(1);
    } catch {
      toast.show(lang === 'en' ? 'Failed to switch workout location plan.' : 'فشل تغيير موقع التمرين وإعادة التوليد.');
    } finally {
      setRegenerating(false);
    }
  };

  const quickNutrition = useMemo(() => {
    if (!profile) return null;
    return calculateNutrition({
      weightKg: Number(profile.currentWeight) || 75,
      heightCm: Number(profile.height) || 175,
      age: Number(profile.age) || 26,
      gender: String(profile.gender || '').toLowerCase() === 'female' ? 'female' : 'male',
      fitnessGoal: profile.fitnessGoal || 'HYPERTROPHY',
      daysPerWeek: Number(profile.daysPerWeek) || 4,
    });
  }, [profile]);

  const getSelectedDay = () => {
    if (activePlan && activePlan.dayWorkouts && activePlan.dayWorkouts.length > 0) {
      const found = activePlan.dayWorkouts.find((dw: any) => dw.dayIndex === selectedDayIndex);
      if (found) return found;
      return activePlan.dayWorkouts[0];
    }
    // Instant Starter Routine for immediate live workout testing
    return {
      id: 'starter_day_1',
      dayIndex: 1,
      title: lang === 'en' ? 'Chest & Triceps Power (Day 1)' : 'تضخيم الصدر والترايسبس (اليوم 1)',
      focusArea: lang === 'en' ? 'Chest, Shoulders & Triceps' : 'الصدر، الأكتاف والترايسبس',
      isRestDay: false,
      exercises: [
        {
          id: 'ex_1',
          name: lang === 'en' ? 'Barbell Bench Press' : 'تمرين البنش برس بالبار (Barbell Bench Press)',
          name_en: 'Barbell Bench Press',
          sets: 4,
          reps: '8-10',
          weight: '60 kg',
          targetMuscle: 'Chest',
          muscle_en: 'chest',
          muscle_ar: 'الصدر',
          gif_url: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Barbell_Bench_Press/0.jpg',
        },
        {
          id: 'ex_2',
          name: lang === 'en' ? 'Incline Dumbbell Press' : 'تمرين تجميع دمبل مائل (Incline Dumbbell Press)',
          name_en: 'Incline Dumbbell Press',
          sets: 3,
          reps: '10-12',
          weight: '24 kg',
          targetMuscle: 'Upper Chest',
          muscle_en: 'chest',
          muscle_ar: 'الصدر العلوي',
          gif_url: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Incline_Dumbbell_Press/0.jpg',
        },
        {
          id: 'ex_3',
          name: lang === 'en' ? 'Dumbbell Chest Flyes' : 'تمرين التفتيح بالدمبل (Dumbbell Flyes)',
          name_en: 'Dumbbell Chest Flyes',
          sets: 3,
          reps: '12-15',
          weight: '14 kg',
          targetMuscle: 'Chest Isolation',
          muscle_en: 'chest',
          muscle_ar: 'عزل الصدر',
          gif_url: '/assets/exercises/exercise_motion_flyes.jpg',
        },
        {
          id: 'ex_4',
          name: lang === 'en' ? 'Triceps Rope Pushdown' : 'دفع كيبل الحبل للترايسبس (Rope Pushdown)',
          name_en: 'Triceps Rope Pushdown',
          sets: 3,
          reps: '12-15',
          weight: '25 kg',
          targetMuscle: 'Triceps',
          muscle_en: 'triceps',
          muscle_ar: 'الترايسبس',
          gif_url: 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Cable_Rope_Pushdown/0.jpg',
        },
      ]
    };
  };

  // Preload today's exercise images in background RAM for 0ms start
  useEffect(() => {
    const today = getSelectedDay();
    if (today?.exercises && today.exercises.length > 0) {
      preloadWorkoutImages(today.exercises);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePlan, selectedDayIndex]);

  const handleStartWorkout = () => {
    const today = getSelectedDay();
    if (!today || !today.exercises || today.exercises.length === 0) return;
    startSession(today);
  };

  const handleQuickCompleteDay = async () => {
    const today = getSelectedDay();
    const todayStr = new Date().toISOString().split('T')[0];
    const durationMin = 45;
    const totalSets = (today?.exercises || []).reduce((acc: number, ex: any) => acc + (Number(ex.sets) || 3), 0) || 16;
    const estimatedVolume = totalSets * 10 * 25; // 4000 kg approx

    try {
      // 1. Log activity to backend & cacheStore
      await api.logWorkoutActivity({
        title: today?.title || (lang === 'en' ? 'Chest & Triceps Power' : 'تمرين اليوم المكتمل'),
        durationMinutes: durationMin,
        volumeKg: estimatedVolume,
        completedSets: totalSets,
        totalExercises: today?.exercises?.length || 4,
      });

      if (today?.id) {
        await api.completeDay(today.id).catch(() => null);
      }

      // 2. Save completion date to local storage
      const existingLogsRaw = localStorage.getItem('beast_completed_workout_dates');
      const existingLogs: string[] = existingLogsRaw ? JSON.parse(existingLogsRaw) : [];
      if (!existingLogs.includes(todayStr)) {
        existingLogs.push(todayStr);
        localStorage.setItem('beast_completed_workout_dates', JSON.stringify(existingLogs));
      }

      setTodayCompletedLocally(true);

      // 3. Dispatch global event for instant UI reflection on Dashboard & Weekly Streak
      window.dispatchEvent(new CustomEvent('beast_workout_completed', {
        detail: {
          dayTitle: today?.title || 'Workout Routine',
          dayNumber: today?.dayIndex || 1,
          totalExercises: today?.exercises?.length || 4,
          totalSetsCompleted: totalSets,
          totalVolumeKg: estimatedVolume,
          durationMinutes: durationMin,
          date: todayStr,
        }
      }));
    } catch (err) {
      console.warn('[handleQuickCompleteDay Error]:', err);
    }
  };

  const todayWorkout = getSelectedDay();

  const computedSummaryStats = useMemo(() => {
    let localDates: string[] = [];
    try {
      const raw = localStorage.getItem('beast_completed_workout_dates');
      localDates = raw ? JSON.parse(raw) : [];
    } catch {}

    let cachedStats: any = null;
    try {
      cachedStats = cacheStore.get('user_stats') || JSON.parse(localStorage.getItem('beastmode_user_stats') || '{}');
    } catch {}

    const effectiveStats = stats || cachedStats || {};
    const workoutLogsCount = Array.isArray(effectiveStats?.workoutLogs) ? effectiveStats.workoutLogs.length : 0;
    const localCount = localDates.length;
    const totalWorkouts = Math.max(
      effectiveStats?.workoutStats?.globalWorkouts || 0,
      effectiveStats?.totalWorkoutsCompleted || 0,
      workoutLogsCount,
      localCount
    );

    const streak = Math.max(
      effectiveStats?.workoutStats?.globalStreak || 0,
      effectiveStats?.currentStreak || 0,
      effectiveStats?.streak || 0,
      localCount > 0 ? localCount : (totalWorkouts > 0 ? 1 : 0)
    );

    const totalMinutes = Math.max(
      effectiveStats?.workoutStats?.globalMinutes || 0,
      effectiveStats?.totalMinutes || 0,
      totalWorkouts * 45
    );

    const totalExercises = Math.max(
      effectiveStats?.workoutStats?.globalExercises || 0,
      effectiveStats?.totalExercisesCompleted || 0,
      totalWorkouts * 4
    );

    return {
      streak,
      totalWorkouts,
      totalMinutes,
      totalExercises,
    };
  }, [stats]);

  return (
    <div style={{ padding: '14px 0' }}>
      {/* Slim 1-Row Greeting & Quick Location Bar */}
      <div
        style={{
          padding: '12px 18px',
          marginBottom: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          borderRadius: '16px',
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid var(--border-color)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: '18px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
            {lang === 'en'
              ? `Hey, ${profile?.name?.split(' ')[0] || 'Beast'} 👋`
              : `أهلاً ${profile?.name?.split(' ')[0] || 'يا بطل'} 👋`}
          </h1>
          <span
            style={{
              fontSize: '11.5px',
              fontWeight: 800,
              padding: '3px 9px',
              borderRadius: '999px',
              background: 'rgba(245, 158, 11, 0.14)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              color: '#f59e0b',
            }}
          >
            🔥 {computedSummaryStats.streak} {lang === 'en' ? 'd streak' : 'أيام التزام'}
          </span>
        </div>

        {/* Compact Location Switcher */}
        {profile && (
          <div style={{ display: 'flex', gap: '4px', background: 'rgba(255,255,255,0.03)', padding: '3px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
            <button
              type="button"
              onClick={() => profile.workoutLocation !== 'GYM' && handleLocationToggle('GYM')}
              disabled={regenerating}
              className={profile.workoutLocation === 'GYM' ? 'glow-btn' : 'secondary-btn'}
              style={{ padding: '5px 10px', fontSize: '11px', borderRadius: '8px', border: 'none' }}
            >
              🏋️‍♂️ {lang === 'en' ? 'Gym' : 'النادي'}
            </button>
            <button
              type="button"
              onClick={() => profile.workoutLocation !== 'HOME' && handleLocationToggle('HOME')}
              disabled={regenerating}
              className={profile.workoutLocation === 'HOME' ? 'glow-btn' : 'secondary-btn'}
              style={{ padding: '5px 10px', fontSize: '11px', borderRadius: '8px', border: 'none' }}
            >
              🏠 {lang === 'en' ? 'Home' : 'البيت'}
            </button>
          </div>
        )}
      </div>

      {regenerating && (
        <div className="glass-panel text-center" style={{ padding: '50px', marginBottom: '24px', border: '1px solid var(--primary)' }}>
          <div style={{ fontSize: '32px', animation: 'spin 2s linear infinite' }}>🔄</div>
          <h3 style={{ marginTop: '15px' }}>
            {loadingMessage || (lang === 'en' ? 'Regenerating Workout Plan...' : 'جاري إعادة توليد وتحديث خطتك الرياضية بالذكاء الاصطناعي...')}
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '5px' }}>
            {lang === 'en' ? 'Tailoring exercises based on your preferred location.' : 'نقوم بتوزيع التمارين والأدوات لتناسب موقع تمرينك الجديد.'}
          </p>
        </div>
      )}

      {loading && !regenerating && (
        <div style={{ padding: '20px 0' }}>
          <SkeletonLoader type="card" count={3} />
        </div>
      )}

      {!loading && !activePlan && !regenerating && (
        <div className="glass-panel text-center" style={{ padding: '40px', maxWidth: '500px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center' }}>
          <Award size={48} color="var(--primary)" style={{ opacity: 0.8 }} />
          <h3>{lang === 'en' ? 'Setup Your Program' : 'صمم برنامجك الرياضي'}</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            {lang === 'en' ? 'Generate a customized weekly plan using your profile details, or complete the onboarding steps.' : 'قم بتوليد جدول تمارين أسبوعي مخصص باستخدام تفاصيل ملفك الشخصي، أو أكمل خطوات التهيئة.'}
          </p>
          
          {profileError && (
            <div style={{ color: 'var(--danger)', fontSize: '13px', fontWeight: 'bold', display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <span>⚠️ {profileError}</span>
              <button 
                onClick={() => onNavigate('profile')} 
                style={{ background: 'transparent', border: 'none', color: 'var(--primary)', textDecoration: 'underline', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}
              >
                {lang === 'en' ? 'Go to Profile page' : 'الذهاب لصفحة الملف الشخصي'}
              </button>
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px', width: '100%', justifyContent: 'center' }}>
            <button onClick={handleGeneratePlan} className="glow-btn" style={{ flex: 1, justifyContent: 'center' }}>
              ⚡ {lang === 'en' ? 'Generate Plan' : 'توليد الجدول ⚡'}
            </button>
            {(!profile || !profile.onboardingCompleted) && (
              <button onClick={() => onNavigate('onboarding')} className="secondary-btn" style={{ flex: 1, justifyContent: 'center' }}>
                {lang === 'en' ? 'Start Onboarding' : 'خطوات التهيئة'}
              </button>
            )}
          </div>
        </div>
      )}

      {!loading && !regenerating && activePlan && (
        <div className="animated-fade" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>

          {/* 1. HERO: Today's Workout Card (Zero-Scroll — First Thing You See!) */}
          {todayWorkout && (() => {
            const todayDateStr = new Date().toISOString().split('T')[0];
            const isTodayCompleted = todayCompletedLocally || (stats?.workoutLogs || []).some((l: any) => {
              const logDate = (l.date || l.createdAt || '').split('T')[0];
              return logDate === todayDateStr;
            });
            const allDays = activePlan?.dayWorkouts || [];

            return (
            <div
              className="glass-panel animated-fade"
              style={{
                padding: '22px',
                border: isTodayCompleted ? '1.5px solid #10b981' : '1.5px solid rgba(0, 210, 255, 0.45)',
                background: isTodayCompleted
                  ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(6, 10, 22, 0.96))'
                  : 'linear-gradient(135deg, rgba(0, 210, 255, 0.1), rgba(6, 10, 22, 0.98))',
                borderRadius: '22px',
                boxShadow: isTodayCompleted
                  ? '0 16px 48px rgba(0, 0, 0, 0.65), 0 0 28px rgba(16, 185, 129, 0.18)'
                  : '0 16px 48px rgba(0, 0, 0, 0.65), 0 0 28px rgba(0, 210, 255, 0.16)',
                position: 'relative',
              }}
            >
              {/* Quick Day Switcher Pills */}
              {allDays.length > 1 && (
                <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '12px', marginBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.06)', scrollbarWidth: 'none' }}>
                  {allDays.map((dw: any) => {
                    const isSelected = dw.dayIndex === selectedDayIndex;
                    return (
                      <button
                        key={dw.dayIndex}
                        type="button"
                        onClick={() => {
                          setSelectedDayIndex(dw.dayIndex);
                          setShowTodayToolsMenu(false);
                        }}
                        style={{
                          padding: '5px 11px',
                          borderRadius: '999px',
                          fontSize: '11.5px',
                          fontWeight: isSelected ? 800 : 600,
                          whiteSpace: 'nowrap',
                          cursor: 'pointer',
                          border: isSelected ? '1px solid var(--primary)' : '1px solid rgba(255,255,255,0.08)',
                          background: isSelected ? 'rgba(0, 210, 255, 0.18)' : 'rgba(255,255,255,0.03)',
                          color: isSelected ? 'var(--primary)' : 'var(--text-secondary)',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {dw.isRestDay ? '🧘 ' : ''}{lang === 'en' ? `Day ${dw.dayIndex}` : `اليوم ${dw.dayIndex}`}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Title + Single Clean Primary CTA + Compact ⋮ Tools Menu */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                <div style={{ flex: '1 1 220px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                    {isTodayCompleted ? (
                      <span className="badge" style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#ffffff', fontSize: '11px', fontWeight: '900', padding: '3px 9px', borderRadius: '8px' }}>
                        {lang === 'en' ? '✅ COMPLETED TODAY 🏆' : '✅ تم إنجاز اليوم 🏆'}
                      </span>
                    ) : (
                      <span className="badge" style={{ background: 'var(--primary)', color: '#050710', fontSize: '11px', fontWeight: '900', padding: '3px 9px', borderRadius: '8px' }}>
                        {lang === 'en' ? '🔥 TODAY\'S SESSION' : '🔥 تمرين اليوم'}
                      </span>
                    )}
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      ⏱️ {todayWorkout.isRestDay ? (lang === 'en' ? 'Recovery' : 'راحة') : `~${todayWorkout.exercises.length * 8} ${lang === 'en' ? 'min' : 'د'} • ${todayWorkout.exercises.length} ${t.exercises}`}
                    </span>
                  </div>
                  <h2 style={{ fontSize: '22px', fontWeight: '900', margin: 0, color: '#ffffff', letterSpacing: '-0.3px' }}>
                    {todayWorkout.title}
                  </h2>
                  {todayWorkout.focusArea && (
                    <p style={{ color: 'var(--text-secondary)', fontSize: '12.5px', margin: '4px 0 0 0' }}>
                      🎯 {todayWorkout.focusArea}
                    </p>
                  )}
                </div>

                {/* Clean Action Area: 1 Primary CTA + 1 Tools Dropdown Button */}
                {!todayWorkout.isRestDay && (
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', position: 'relative' }}>
                    {sessionState.status === 'active' || sessionState.status === 'resting' || sessionState.status === 'paused' ? (
                      <button
                        type="button"
                        onClick={maximizePlayer}
                        className="glow-btn shimmer-glow"
                        style={{
                          padding: '13px 24px',
                          fontSize: '15px',
                          fontWeight: '900',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          background: 'linear-gradient(135deg, #10b981, #059669)',
                          border: 'none',
                          boxShadow: '0 0 24px rgba(16, 185, 129, 0.45)',
                          borderRadius: '14px',
                        }}
                      >
                        <Play size={16} fill="#fff" />
                        <span>{lang === 'en' ? 'Resume Workout' : 'استئناف التمرين'}</span>
                      </button>
                    ) : isTodayCompleted ? (
                      <button
                        type="button"
                        onClick={() => setShowRoutineCardModal(true)}
                        className="glow-btn"
                        style={{
                          padding: '12px 22px',
                          fontSize: '14px',
                          fontWeight: '800',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          background: 'linear-gradient(135deg, #10b981, #059669)',
                          borderRadius: '14px',
                        }}
                      >
                        <CheckCircle2 size={16} />
                        <span>{lang === 'en' ? 'Share Achievement 📸' : 'مشاركة الإنجاز 📸'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleStartWorkout}
                        className="glow-btn shimmer-glow"
                        style={{
                          padding: '13px 26px',
                          fontSize: '15.5px',
                          fontWeight: '900',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          borderRadius: '14px',
                          background: 'linear-gradient(135deg, #00d2ff, #0077ff)',
                          boxShadow: '0 8px 28px rgba(0, 210, 255, 0.4)',
                        }}
                      >
                        <Play size={17} fill="#050710" />
                        <span>{lang === 'en' ? 'Start Workout' : 'ابدأ تمرين اليوم'}</span>
                      </button>
                    )}

                    {/* Compact ⋮ Secondary Tools Button */}
                    <button
                      type="button"
                      onClick={() => setShowTodayToolsMenu((v) => !v)}
                      aria-label={lang === 'en' ? 'Workout options' : 'خيارات التمرين'}
                      className="secondary-btn"
                      style={{
                        width: '44px',
                        height: '44px',
                        padding: 0,
                        borderRadius: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: showTodayToolsMenu ? 'rgba(0, 210, 255, 0.16)' : 'rgba(255,255,255,0.05)',
                        borderColor: showTodayToolsMenu ? 'var(--primary)' : 'var(--border-color)',
                      }}
                    >
                      <MoreVertical size={18} />
                    </button>

                    {showTodayToolsMenu && (
                      <div
                        className="glass-panel animated-fade"
                        style={{
                          position: 'absolute',
                          top: '52px',
                          insetInlineEnd: 0,
                          minWidth: '210px',
                          padding: '8px',
                          borderRadius: '14px',
                          border: '1px solid var(--border-color)',
                          background: 'rgba(10, 15, 28, 0.98)',
                          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.7)',
                          zIndex: 40,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => { setShowDynamicWarmupModal(true); setShowTodayToolsMenu(false); }}
                          className="secondary-btn"
                          style={{ width: '100%', justifyContent: 'flex-start', padding: '9px 12px', fontSize: '12.5px', border: 'none', background: 'transparent' }}
                        >
                          🤸‍♂️ {lang === 'en' ? '3-Min Warmup' : 'إحماء سريع (3 دقائق)'}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setShowBodyMap(!showBodyMap); setShowTodayToolsMenu(false); }}
                          className="secondary-btn"
                          style={{ width: '100%', justifyContent: 'flex-start', padding: '9px 12px', fontSize: '12.5px', border: 'none', background: 'transparent' }}
                        >
                          🗺️ {lang === 'en' ? 'Muscle Anatomy Map' : 'المجسم العضلي التفاعلي'}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setShowRoutineCardModal(true); setShowTodayToolsMenu(false); }}
                          className="secondary-btn"
                          style={{ width: '100%', justifyContent: 'flex-start', padding: '9px 12px', fontSize: '12.5px', border: 'none', background: 'transparent' }}
                        >
                          📷 {lang === 'en' ? 'Share Routine Card' : 'بطاقة مشاركة التمرين'}
                        </button>
                        {sessionState.status === 'active' || sessionState.status === 'resting' || sessionState.status === 'paused' ? (
                          <button
                            type="button"
                            onClick={() => { finishWorkoutSession(); setShowTodayToolsMenu(false); }}
                            className="secondary-btn"
                            style={{ width: '100%', justifyContent: 'flex-start', padding: '9px 12px', fontSize: '12.5px', border: 'none', background: 'transparent', color: '#10b981' }}
                          >
                            🏆 {lang === 'en' ? 'Finish & Log Now' : 'إنهاء وحفظ الجلسة'}
                          </button>
                        ) : isTodayCompleted ? (
                          <button
                            type="button"
                            onClick={() => { handleStartWorkout(); setShowTodayToolsMenu(false); }}
                            className="secondary-btn"
                            style={{ width: '100%', justifyContent: 'flex-start', padding: '9px 12px', fontSize: '12.5px', border: 'none', background: 'transparent' }}
                          >
                            <RefreshCw size={13} /> {lang === 'en' ? 'Replay Session' : 'إعادة التمرين'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => { handleQuickCompleteDay(); setShowTodayToolsMenu(false); }}
                            className="secondary-btn"
                            style={{ width: '100%', justifyContent: 'flex-start', padding: '9px 12px', fontSize: '12.5px', border: 'none', background: 'transparent', color: '#10b981' }}
                          >
                            ✅ {lang === 'en' ? 'Mark Day Complete' : 'إتمام اليوم سريعاً'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Collapsible Interactive 3D Anatomy Map */}
              {showBodyMap && (
                <div className="animated-fade" style={{ marginTop: '16px' }}>
                  <InteractiveBodyMap
                    lang={lang}
                    selectedMuscle={selectedBodyMuscle}
                    onSelectMuscle={(m) => setSelectedBodyMuscle(m)}
                  />
                </div>
              )}

              {todayWorkout.isRestDay ? (
                <div style={{ textAlign: 'center', padding: '20px 10px 6px', display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'center' }}>
                  <span style={{ fontSize: '36px' }}>🧘‍♂️</span>
                  <h4 style={{ fontWeight: 'bold', margin: 0 }}>{t.restDayTitle}</h4>
                  <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', maxWidth: '400px', lineHeight: '1.5', margin: 0 }}>{t.restDayDesc}</p>
                </div>
              ) : (
                <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <button
                    type="button"
                    onClick={() => setShowTodayExercisePreview((v) => !v)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '2px 0',
                    }}
                  >
                    <span>
                      {showTodayExercisePreview
                        ? lang === 'en'
                          ? `Hide exercises (${todayWorkout.exercises.length})`
                          : `إخفاء قائمة التمارين (${todayWorkout.exercises.length})`
                        : lang === 'en'
                        ? `Preview ${todayWorkout.exercises.length} exercises`
                        : `عرض تمارين اليوم (${todayWorkout.exercises.length} تمارين)`}
                    </span>
                    {showTodayExercisePreview ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>

                  {showTodayExercisePreview && (
                    <div className="animated-fade" style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                      {todayWorkout.exercises.map((ex: any) => {
                        let cleanEnName = ex.name_en || ex.name || '';
                        const match = (ex.name || '').match(/\(([^)]+)\)/);
                        if (match && /[a-zA-Z]/.test(match[1])) {
                          cleanEnName = match[1].trim();
                        }

                        return (
                          <div
                            key={ex.id}
                            onClick={() => setWikiExercise({
                              ...ex,
                              name_en: cleanEnName,
                              name_ar: ex.name_ar || ex.name,
                              muscle_en: ex.muscle_en || ex.targetMuscle || 'Chest',
                              instructions_ar: ex.exerciseTips || ex.instructions_ar || '',
                              image_url: ex.imageUrl || ex.gif_url || null,
                            })}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '10px 14px',
                              background: isTodayCompleted ? 'rgba(16, 185, 129, 0.06)' : 'rgba(255,255,255,0.03)',
                              border: isTodayCompleted ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid var(--border-color)',
                              borderRadius: '12px',
                              fontSize: '13px',
                              cursor: 'pointer',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                              <span style={{ color: isTodayCompleted ? '#10b981' : 'var(--primary)', fontSize: '15px' }}>
                                {isTodayCompleted ? '✅' : '⚡'}
                              </span>
                              <span style={{ fontWeight: '700', color: isTodayCompleted ? '#10b981' : 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {ex.name}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                              <span className="badge" style={{ color: 'var(--primary)', background: 'rgba(0, 210, 255, 0.08)', border: '1px solid rgba(0, 210, 255, 0.2)', fontSize: '11.5px', fontWeight: 'bold', padding: '3px 8px', borderRadius: '8px' }}>
                                {ex.sets} × {ex.reps}
                              </span>
                              <Info size={14} style={{ color: 'var(--text-muted)' }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
            );
          })()}

          {/* Weekly Check-In Card / Coach Feedback Card (Shown only when relevant) */}
          {(() => {
            if (latestCheckIn && !latestCheckIn.applied) {
              return (
                <div className="glass-panel animated-fade" style={{ padding: '20px', borderInlineStart: '5px solid var(--primary)', background: 'rgba(0, 210, 255, 0.03)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                    <span style={{ fontSize: '22px' }}>🤖</span>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 'bold', color: 'var(--primary)' }}>
                        {lang === 'en' ? 'Coach AI Weekly Feedback' : 'نصيحة مدرب الذكاء الاصطناعي الأسبوعية'}
                      </h4>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                        {new Date(latestCheckIn.date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <p style={{ fontSize: '13px', lineHeight: '1.6', color: 'var(--text-secondary)', fontStyle: 'italic', marginBottom: '12px' }}>
                    "{latestCheckIn.aiRecommendation?.trim() || (lang === 'en' 
                      ? 'Welcome Champion! Start logging your daily workout sessions so Coach AI can analyze your performance and deliver customized weekly advice 🦍🔥' 
                      : 'أهلاً بك يا بطل! ابدأ بتسجيل تمارينك اليومية ليقوم المدرب الذكي بتحليل أدائك وتقديم نصائح أسبوعية مخصصة 🦍🔥')}"
                  </p>
                  <button
                    onClick={handleApplySuggestions}
                    disabled={submittingCheckIn}
                    className="glow-btn"
                    style={{ padding: '8px 16px', fontSize: '12.5px' }}
                  >
                    {submittingCheckIn ? (lang === 'en' ? 'Applying...' : 'جاري التطبيق...') : (lang === 'en' ? 'Apply Suggestions ⚡' : 'تطبيق التعديلات المقترحة ⚡')}
                  </button>
                </div>
              );
            }

            if (checkInDue) {
              return (
                <div className="glass-panel animated-fade" style={{ padding: '18px', border: '1px solid var(--primary)', background: 'var(--primary-glow)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <span className="badge" style={{ background: 'var(--primary)', color: '#050710', fontWeight: 'bold' }}>
                        📅 {lang === 'en' ? 'Weekly AI Check-In' : 'التقييم الأسبوعي بالذكاء الاصطناعي'}
                      </span>
                      <h3 style={{ fontSize: '16px', fontWeight: '900', marginTop: '6px', marginBottom: 0 }}>
                        {lang === 'en' ? 'How was your fitness progress this week?' : 'كيف كان تقدمك الرياضي هذا الأسبوع؟'}
                      </h3>
                    </div>
                    <button
                      onClick={() => setShowCheckInModal(true)}
                      className="glow-btn"
                      style={{ padding: '9px 18px', fontSize: '13px' }}
                    >
                      {lang === 'en' ? 'Check In Now ⚡' : 'ابدأ التقييم الآن ⚡'}
                    </button>
                  </div>
                </div>
              );
            }

            return null;
          })()}

          {/* 2. Weekly Streak Strip */}
          <WeeklyStreakBar
            lang={lang}
            workoutLogs={stats?.workoutLogs || []}
            streakCount={stats?.currentStreak || 0}
          />

          {/* 3. Trio Metric Cards Grid */}
          <div className="trio-metric-grid">
            <div className="trio-metric-card">
              <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Flame size={20} color="#f59e0b" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '600' }}>
                  {t.burnedCalories}
                </span>
                <span style={{ fontSize: '15px', fontWeight: '900', color: '#f59e0b' }}>
                  {((stats?.totalWorkoutsCompleted || 0) * 380).toLocaleString()} <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>kcal</span>
                </span>
              </div>
            </div>

            <div className="trio-metric-card">
              <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(0, 210, 255, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Timer size={20} color="#00d2ff" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '600' }}>
                  {t.totalMinutes}
                </span>
                <span style={{ fontSize: '15px', fontWeight: '900', color: '#00d2ff' }}>
                  {((stats?.totalWorkoutsCompleted || 0) * 45)} <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>{lang === 'en' ? 'min' : 'دقيقة'}</span>
                </span>
              </div>
            </div>

            <div className="trio-metric-card">
              <div style={{ padding: '8px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Dumbbell size={20} color="#10b981" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '600' }}>
                  {t.totalVolume}
                </span>
                <span style={{ fontSize: '15px', fontWeight: '900', color: '#10b981' }}>
                  {(((stats?.totalVolumeKg || 0)) / 1000).toFixed(1)} <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>Ton</span>
                </span>
              </div>
            </div>
          </div>

          {/* 4. Live Daily Hydration Widget */}
          <LiveHydrationWidget
            lang={lang}
            onOpenFullModal={() => setShowRecoveryModal(true)}
          />

          {/* Top Widgets Row: Streak, Workouts, Minutes, Exercises */}
          <div className="grid-responsive-4col">
            {/* Streak Counter */}
            <div
              onClick={() => setShowRecoveryModal(true)}
              className="glass-panel"
              style={{
                padding: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '15px',
                cursor: 'pointer',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                transition: 'all 0.2s ease',
              }}
              title={lang === 'en' ? 'Click to view Recovery & Streak Badges' : 'انقر لعرض الاستشفاء وشارات الالتزام'}
            >
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '12px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Flame size={28} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{lang === 'en' ? 'Workout Streak' : 'أيام الالتزام'}</span>
                  <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', fontWeight: 'bold' }}>🏅</span>
                </div>
                <h2 style={{ fontSize: '22px', fontWeight: '900', color: '#ef4444', marginTop: '2px', whiteSpace: 'nowrap' }}>
                  {computedSummaryStats.streak} {lang === 'en' ? 'Days' : 'يوم'}
                </h2>
              </div>
            </div>

            {/* Total Workouts */}
            <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', padding: '12px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Dumbbell size={28} />
              </div>
              <div>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{lang === 'en' ? 'Total Workouts' : 'إجمالي الحصص'}</span>
                <h2 style={{ fontSize: '22px', fontWeight: '900', color: '#3b82f6', marginTop: '2px', whiteSpace: 'nowrap' }}>
                  {computedSummaryStats.totalWorkouts} {lang === 'en' ? 'Sessions' : 'حصة'}
                </h2>
              </div>
            </div>

            {/* Estimated Minutes */}
            <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', padding: '12px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Timer size={28} />
              </div>
              <div>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{lang === 'en' ? 'Estimated Minutes' : 'دقائق التمرين'}</span>
                <h2 style={{ fontSize: '22px', fontWeight: '900', color: '#f59e0b', marginTop: '2px', whiteSpace: 'nowrap' }}>
                  {computedSummaryStats.totalMinutes} {lang === 'en' ? 'Min' : 'دقيقة'}
                </h2>
              </div>
            </div>

            {/* Completed Exercises */}
            <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '12px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Award size={28} />
              </div>
              <div>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{lang === 'en' ? 'Completed Exercises' : 'التمارين المنجزة'}</span>
                <h2 style={{ fontSize: '22px', fontWeight: '900', color: '#10b981', marginTop: '2px', whiteSpace: 'nowrap' }}>
                  {computedSummaryStats.totalExercises} {lang === 'en' ? 'Exs' : 'تمرين'}
                </h2>
              </div>
            </div>
          </div>

          {/* Smart Nutrition & Macro Coach Card */}
          {quickNutrition && (
            <div
              className="glass-panel animated-fade"
              style={{
                padding: '20px 24px',
                borderRadius: '16px',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.05), rgba(6, 182, 212, 0.05))',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: '280px' }}>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '14px',
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Utensils size={24} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '800', margin: 0 }}>
                      {lang === 'en' ? 'Smart Nutrition & Macro Coach 🥗' : 'خطة التغذية والماكروز اليومية 🥗'}
                    </h3>
                    <span
                      style={{
                        fontSize: '10px',
                        padding: '2px 7px',
                        borderRadius: '10px',
                        background: 'rgba(245, 158, 11, 0.15)',
                        color: '#f59e0b',
                        fontWeight: '700',
                      }}
                    >
                      AI TDEE
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '6px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                    <span>🔥 <strong style={{ color: 'var(--primary)' }}>{quickNutrition.workoutDay.calories}</strong> kcal</span>
                    <span>🥩 {lang === 'en' ? 'Protein:' : 'البروتين:'} <strong style={{ color: '#ef4444' }}>{quickNutrition.workoutDay.proteinGrams}g</strong></span>
                    <span>🌾 {lang === 'en' ? 'Carbs:' : 'الكارب:'} <strong style={{ color: '#f59e0b' }}>{quickNutrition.workoutDay.carbsGrams}g</strong></span>
                    <span>🥑 {lang === 'en' ? 'Fats:' : 'الدهون:'} <strong style={{ color: 'var(--primary)' }}>{quickNutrition.workoutDay.fatsGrams}g</strong></span>
                    <span>💧 {lang === 'en' ? 'Water:' : 'الماء:'} <strong style={{ color: 'var(--secondary)' }}>{quickNutrition.waterIntakeLiters}L</strong></span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setShowRecoveryModal(true)}
                  className="secondary-btn"
                  style={{ padding: '8px 14px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px', borderColor: 'var(--secondary)', color: 'var(--secondary)' }}
                >
                  <Droplets size={14} />
                  <span>{lang === 'en' ? 'Hydration & Badges' : 'الماء والشارات 💧'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowGalleryModal(true)}
                  className="secondary-btn"
                  style={{ padding: '8px 14px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px', borderColor: '#ec4899', color: '#ec4899' }}
                >
                  <Camera size={14} />
                  <span>{lang === 'en' ? 'Transformation Photos' : 'معرض الصور 📷'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowNutritionModal(true)}
                  className="glow-btn"
                  style={{ padding: '8px 16px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <span>{lang === 'en' ? 'Macro Coach 🥗' : 'خطة الماكروز 🥗'}</span>
                  <ChevronRight size={14} style={{ transform: lang === 'ar' ? 'rotate(180deg)' : 'none' }} />
                </button>
              </div>
            </div>
          )}

          {/* Weekly Overview Planner */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <Calendar size={20} color="var(--primary)" />
              <h3 style={{ fontSize: '16px', fontWeight: '800' }}>
                {lang === 'en' ? 'Weekly Workout Schedule Overview' : 'مخطط وجدول تمارين الأسبوع'}
              </h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {activePlan.dayWorkouts.map((dw: any) => {
                const isSelected = dw.dayIndex === selectedDayIndex;
                
                // Calculate the exact date for this dayIndex in the current week
                const start = new Date(activePlan.startDate);
                start.setHours(0, 0, 0, 0);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const diffDays = Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
                let currentWeek = Math.floor(diffDays / 7);
                if (currentWeek < 0) currentWeek = 0;
                
                const targetDate = new Date(start);
                targetDate.setDate(start.getDate() + (currentWeek * 7) + (dw.dayIndex - 1));

                const hasLogged = dw.exercises.some((ex: any) => 
                  ex.progressLogs && ex.progressLogs.some((log: any) => 
                    new Date(log.date).toDateString() === targetDate.toDateString()
                  )
                );

                return (
                  <div
                    key={dw.id}
                    onClick={() => setSelectedDayIndex(dw.dayIndex)}
                    className="glass-panel animated-fade"
                    style={{
                      padding: '12px 16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                      background: isSelected ? 'var(--primary-glow)' : 'rgba(255,255,255,0.01)',
                      transition: 'all 0.2s',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: dw.isRestDay ? 'var(--text-muted)' : 'var(--primary)',
                        }}
                      />
                      <div>
                        <h4 style={{ fontSize: '13px', fontWeight: '800', margin: 0 }}>
                          {lang === 'en' ? `Day ${dw.dayIndex}` : `اليوم ${dw.dayIndex}`}: {dw.title.split(' - ')[1] || dw.title}
                        </h4>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          {dw.focusArea}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {hasLogged && (
                        <span style={{ fontSize: '11px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 'bold' }}>
                          <CheckCircle2 size={14} />
                          {lang === 'en' ? 'Completed' : 'مكتمل'}
                        </span>
                      )}
                      {dw.isRestDay && (
                        <span className="badge" style={{ background: 'rgba(255,255,255,0.05)', fontSize: '10px' }}>
                          {lang === 'en' ? 'Rest' : 'راحة'}
                        </span>
                      )}
                      <ChevronRight size={16} style={{ opacity: 0.5, transform: lang === 'ar' ? 'rotate(180deg)' : 'none' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}


      {/* CHECK-IN MODAL */}
      {showCheckInModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(5, 7, 16, 0.96)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <form
            onSubmit={handleSubmitCheckIn}
            className="glass-panel animated-fade"
            style={{ width: '100%', maxWidth: '480px', padding: '24px', border: '1px solid var(--primary)', display: 'flex', flexDirection: 'column', gap: '20px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '800' }}>
                📅 {lang === 'en' ? 'Weekly AI Check-In' : 'التقييم الأسبوعي للمدرب'}
              </h3>
              <button type="button" onClick={() => setShowCheckInModal(false)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '20px', cursor: 'pointer' }}>✕</button>
            </div>

            {/* Question 1: How did workouts feel? */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold' }}>
                1. {lang === 'en' ? 'How did your workouts feel this week?' : 'كيف شعرت بصعوبة التمارين هذا الأسبوع؟'}
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                {(['EASY', 'NORMAL', 'HARD'] as const).map((feel) => {
                  const labelEn = feel === 'EASY' ? 'Too Easy' : feel === 'NORMAL' ? 'Just Right' : 'Too Hard';
                  const labelAr = feel === 'EASY' ? 'سهل جداً' : feel === 'NORMAL' ? 'مناسب' : 'صعب جداً';
                  const active = checkInFeel === feel;
                  return (
                    <button
                      key={feel}
                      type="button"
                      onClick={() => setCheckInFeel(feel)}
                      className={active ? 'glow-btn' : 'secondary-btn'}
                      style={{ padding: '8px', fontSize: '12px', justifyContent: 'center' }}
                    >
                      {lang === 'en' ? labelEn : labelAr}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question 2: Did you complete all sessions? */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold' }}>
                2. {lang === 'en' ? 'Did you complete all planned sessions?' : 'هل أكملت جميع الجلسات المجدولة؟'}
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                {(['YES', 'MOSTLY', 'NO'] as const).map((comp) => {
                  const labelEn = comp === 'YES' ? 'Yes' : comp === 'MOSTLY' ? 'Mostly' : 'No';
                  const labelAr = comp === 'YES' ? 'نعم بالكامل' : comp === 'MOSTLY' ? 'معظمها' : 'لا';
                  const active = checkInCompleted === comp;
                  return (
                    <button
                      key={comp}
                      type="button"
                      onClick={() => setCheckInCompleted(comp)}
                      className={active ? 'glow-btn' : 'secondary-btn'}
                      style={{ padding: '8px', fontSize: '12px', justifyContent: 'center' }}
                    >
                      {lang === 'en' ? labelEn : labelAr}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question 3: Pain / Discomfort */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold' }}>
                3. {lang === 'en' ? 'Any pain or discomfort? (Optional)' : 'هل تشعر بأي ألم أو إصابة؟ (اختياري)'}
              </label>
              <textarea
                value={checkInPain}
                onChange={(e) => setCheckInPain(e.target.value)}
                placeholder={lang === 'en' ? 'E.g., lower back tightness, knee pain...' : 'مثال: ألم خفيف في أسفل الظهر، أو الركبة...'}
                className="input-field"
                rows={3}
                style={{ resize: 'none', padding: '10px', fontSize: '13px' }}
              />
            </div>

            <button
              type="submit"
              disabled={submittingCheckIn}
              className="glow-btn"
              style={{ justifyContent: 'center', padding: '12px', fontSize: '14px', marginTop: '10px' }}
            >
              {submittingCheckIn ? (lang === 'en' ? 'Analyzing with AI...' : 'جاري التحليل بالذكاء الاصطناعي...') : (lang === 'en' ? 'Submit Check-In' : 'إرسال التقييم الأسبوعي')}
            </button>
          </form>
        </div>
      )}

      {/* MuscleWiki Detail Modal */}
      {wikiExercise && (
        <MuscleWikiModal
          exercise={wikiExercise}
          lang={lang}
          onClose={() => setWikiExercise(null)}
        />
      )}

      {/* Smart Nutrition & Macro Coach Modal */}
      <SmartNutritionModal
        isOpen={showNutritionModal}
        lang={lang}
        userProfile={profile}
        onClose={() => setShowNutritionModal(false)}
      />

      {/* Recovery & Gamification Badges Hub Modal */}
      <RecoveryTrackerModal
        isOpen={showRecoveryModal}
        lang={lang}
        globalStreak={stats?.workoutStats?.globalStreak || 0}
        totalWorkouts={stats?.workoutStats?.globalWorkouts || 0}
        defaultWaterTargetLiters={quickNutrition?.waterIntakeLiters || 3.0}
        onClose={() => setShowRecoveryModal(false)}
      />

      {/* Transformation Photo Gallery Modal */}
      <TransformationGalleryModal
        isOpen={showGalleryModal}
        lang={lang}
        currentWeight={profile?.currentWeight ? parseFloat(profile.currentWeight) : 75}
        onClose={() => setShowGalleryModal(false)}
      />

      {/* Routine Card Export Modal */}
      {todayWorkout && (
        <RoutineCardExportModal
          isOpen={showRoutineCardModal}
          lang={lang}
          planTitle={activePlan?.title || (lang === 'en' ? 'BeastMode Routine' : 'جدول الوحش اليومي')}
          dayTitle={todayWorkout.title}
          dayIndex={todayWorkout.dayIndex || 1}
          focusArea={todayWorkout.focusArea}
          exercises={todayWorkout.exercises || []}
          onClose={() => setShowRoutineCardModal(false)}
        />
      )}

      {/* Dynamic Mobility Warmup Modal */}
      <DynamicWarmupModal
        isOpen={showDynamicWarmupModal}
        lang={lang}
        focusArea={todayWorkout?.focusArea || ''}
        onClose={() => setShowDynamicWarmupModal(false)}
      />
    </div>
  );
};
