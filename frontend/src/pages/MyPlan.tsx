import React, { useState, useEffect } from 'react';
import { toast } from '../utils/toast';
import { confirmAction } from '../utils/confirmDialog';
import { api } from '../services/api';
import { Edit2, Edit3, Trash2, ArrowLeftRight, Plus, Sparkles, AlertCircle, Info, ChevronDown, ChevronUp } from 'lucide-react';
import { translations } from '../utils/translations';
import { MuscleWikiModal } from '../components/MuscleWikiModal';
import { ExerciseImage } from '../components/ExerciseImage';
import { PresetPlansModal } from '../components/PresetPlansModal';
import { MultiPlanManagerModal } from '../components/MultiPlanManagerModal';
import { RoutineCardExportModal } from '../components/RoutineCardExportModal';
import { DynamicWarmupModal } from '../components/DynamicWarmupModal';
import { PlanHistoryModal } from '../components/plan/PlanHistoryModal';
import { PlanExerciseSwapModal } from '../components/plan/PlanExerciseSwapModal';
import { ExercisePickerModal } from '../components/plan/ExercisePickerModal';
import { EditPlanExerciseModal } from '../components/plan/EditPlanExerciseModal';
import { PlanQuickSwapModal } from '../components/plan/PlanQuickSwapModal';
import { AddCustomExerciseModal } from '../components/plan/AddCustomExerciseModal';
import { ImportPlanModal } from '../components/plan/ImportPlanModal';
import { PlanToolsHeader } from '../components/plan/PlanToolsHeader';
import { ManualPlanBuilderModal } from '../components/plan/ManualPlanBuilderModal';
import {
  getDayName as getDayNameForLang,
  getEstimatedDuration as getEstimatedDurationForLang,
  getRestTime as getRestTimeForLang,
  getSmartCooldownRoutine as getSmartCooldownRoutineForLang,
  getSmartWarmupRoutine as getSmartWarmupRoutineForLang,
  normalizeEquipment,
  normalizeTargetMuscle,
} from '../utils/planRoutines';
import type { PresetPlan } from '../utils/presetWorkoutPlans';
import { createDefault7Days } from '../services/planService';
import { cacheStore } from '../utils/cacheStore';
import {
  enrichParsedPlanWithCatalog,
  inferPrimaryMuscleFromDay,
  type ExerciseMatchSuggestion,
} from '../utils/exerciseMatcher';
import { useWorkoutSession } from '../context/WorkoutSessionContext';

interface MyPlanProps {
  lang: 'ar' | 'en';
  onNavigate: (view: string) => void;
  onboardingCompleted?: boolean;
}

export const MyPlan: React.FC<MyPlanProps> = ({ lang, onNavigate, onboardingCompleted: _onboardingCompleted }) => {
  const t = translations[lang] || translations.ar;
  const { startSession } = useWorkoutSession();
  const [activePlan, setActivePlan] = useState<any>(() => cacheStore.get('active_plan'));
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(1);
  const [loading, setLoading] = useState(() => !cacheStore.get('active_plan'));

  // Modals / Views state
  const [editingExercise, setEditingExercise] = useState<any | null>(null);
  const [addingCustom, setAddingCustom] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showManualBuilder, setShowManualBuilder] = useState(false);
  const [showPresetPlansModal, setShowPresetPlansModal] = useState(false);
  const [showMultiPlanModal, setShowMultiPlanModal] = useState(false);
  const [routineCardDay, setRoutineCardDay] = useState<any | null>(null);
  const [dynamicWarmupDay, setDynamicWarmupDay] = useState<any | null>(null);
  const [manualTitle, setManualTitle] = useState(lang === 'en' ? 'Custom Gym Routine' : 'جدولي التدريبي اليدوي');
  const [manualActiveDayIdx, setManualActiveDayIdx] = useState(1);
  const [manualSaving, setManualSaving] = useState(false);
  const [manualRowSuggestions, setManualRowSuggestions] = useState<{ dayIdx: number; exIdx: number; list: any[] } | null>(null);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [manualDays, setManualDays] = useState<Array<{ dayIndex: number; title: string; focusArea: string; isRestDay: boolean; exercises: any[] }>>([
    { dayIndex: 1, title: lang === 'en' ? 'Push (Chest & Triceps)' : 'دفع (صدر وترايسبس وأكتاف)', focusArea: lang === 'en' ? 'Chest, Triceps' : 'صدر، ترايسبس', isRestDay: false, exercises: [
      { name: lang === 'en' ? 'Barbell Bench Press' : 'بنش برس بالبار مستوي', targetMuscle: 'Chest', sets: 4, reps: '8-10', weight: 'Barbell' },
      { name: lang === 'en' ? 'Incline Dumbbell Press' : 'ضغط دمبلز مائل للأعلى', targetMuscle: 'Chest', sets: 3, reps: '10-12', weight: 'Dumbbells' },
      { name: lang === 'en' ? 'Dumbbell Lateral Raise' : 'رفرفة جانبية للأكتاف بالدمبلز', targetMuscle: 'Shoulders', sets: 3, reps: '12-15', weight: 'Dumbbells' },
      { name: lang === 'en' ? 'Cable Tricep Pushdown' : 'دفع كيبل ترايسبس لأسفل', targetMuscle: 'Triceps', sets: 3, reps: '12-15', weight: 'Cable' },
    ] },
    { dayIndex: 2, title: lang === 'en' ? 'Pull (Back & Biceps)' : 'سحب (ظهر وبايسبس)', focusArea: lang === 'en' ? 'Back, Biceps' : 'ظهر، بايسبس', isRestDay: false, exercises: [
      { name: lang === 'en' ? 'Lat Pulldown' : 'سحب عالي للظهر (لاتس)', targetMuscle: 'Back', sets: 4, reps: '10-12', weight: 'Cable' },
      { name: lang === 'en' ? 'Seated Cable Row' : 'سحب أرضي للظهر بالكيبل', targetMuscle: 'Back', sets: 3, reps: '10-12', weight: 'Cable' },
      { name: lang === 'en' ? 'Dumbbell Bicep Curl' : 'تبادل بايسبس بالدمبلز', targetMuscle: 'Biceps', sets: 3, reps: '12', weight: 'Dumbbells' },
      { name: lang === 'en' ? 'Face Pulls' : 'سحب حبل للكتف الخلفي والترابيس', targetMuscle: 'Shoulders', sets: 3, reps: '15', weight: 'Cable' },
    ] },
    { dayIndex: 3, title: lang === 'en' ? 'Legs & Abs' : 'أرجل وبطن وكور', focusArea: lang === 'en' ? 'Legs, Abs' : 'أرجل، بطن', isRestDay: false, exercises: [
      { name: lang === 'en' ? 'Barbell Squat' : 'سكوات بالبار (قرفصاء)', targetMuscle: 'Quadriceps', sets: 4, reps: '8-10', weight: 'Barbell' },
      { name: lang === 'en' ? 'Leg Press' : 'دفع أرجل بجهاز المكبس', targetMuscle: 'Quadriceps', sets: 3, reps: '10-12', weight: 'Machine' },
      { name: lang === 'en' ? 'Standing Calf Raise' : 'رفع السمانة واقفاً', targetMuscle: 'Calves', sets: 4, reps: '15', weight: 'Machine' },
      { name: lang === 'en' ? 'Hanging Leg Raise' : 'رفع الأرجل على العقله للبطن', targetMuscle: 'Abs', sets: 3, reps: '15', weight: 'Bodyweight' },
    ] },
    { dayIndex: 4, title: lang === 'en' ? 'Rest & Recovery' : 'يوم راحة واستشفاء', focusArea: lang === 'en' ? 'Recovery' : 'استشفاء', isRestDay: true, exercises: [] },
    { dayIndex: 5, title: lang === 'en' ? 'Upper Body Power' : 'جزء علوي شامل', focusArea: lang === 'en' ? 'Upper Body' : 'جزء علوي', isRestDay: false, exercises: [
      { name: lang === 'en' ? 'Overhead Shoulder Press' : 'ضغط أكتاف بالدمبلز جالس', targetMuscle: 'Shoulders', sets: 4, reps: '8-10', weight: 'Dumbbells' },
      { name: lang === 'en' ? 'Dumbbell Chest Fly' : 'تفتيح صدر بالدمبلز مستوي', targetMuscle: 'Chest', sets: 3, reps: '12-15', weight: 'Dumbbells' },
      { name: lang === 'en' ? 'Barbell Bicep Curl' : 'بايسبس بالبار مستقيم', targetMuscle: 'Biceps', sets: 3, reps: '10-12', weight: 'Barbell' },
      { name: lang === 'en' ? 'EZ-Bar Skullcrusher' : 'ترايسبس بالبار المتعرج استلقاء', targetMuscle: 'Triceps', sets: 3, reps: '10-12', weight: 'Barbell' },
    ] },
    { dayIndex: 6, title: lang === 'en' ? 'Lower Body & Core' : 'جزء سفلي وبطن', focusArea: lang === 'en' ? 'Lower Body' : 'جزء سفلي', isRestDay: false, exercises: [
      { name: lang === 'en' ? 'Romanian Deadlift' : 'ديدليفت روماني بالبار (أرجل خلفية)', targetMuscle: 'Hamstrings', sets: 4, reps: '8-10', weight: 'Barbell' },
      { name: lang === 'en' ? 'Leg Extension' : 'فرد أرجل أمامي بالجهاز', targetMuscle: 'Quadriceps', sets: 3, reps: '12-15', weight: 'Machine' },
      { name: lang === 'en' ? 'Plank' : 'تمرين البلانك للبطن والكور', targetMuscle: 'Abs', sets: 3, reps: '60s', weight: 'Bodyweight' },
    ] },
    { dayIndex: 7, title: lang === 'en' ? 'Rest Day' : 'يوم راحة', focusArea: lang === 'en' ? 'Recovery' : 'استشفاء', isRestDay: true, exercises: [] },
  ]);
  
  // Alternatives State
  const [swapExerciseId, setSwapExerciseId] = useState<number | null>(null);
  const [alternativesList, setAlternativesList] = useState<any[]>([]);
  const [alternativesLoading, setAlternativesLoading] = useState(false);

  // Forms State
  const [importListText, setImportListText] = useState('');
  const [importLoading, setImportLoading] = useState(false);
  const [fileLoading, setFileLoading] = useState(false);
  const [importPreview, setImportPreview] = useState<any | null>(null);
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [manualEditingPlanId, setManualEditingPlanId] = useState<number | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  
  // Custom states for smart match and tabbed preview
  const [libraryExercises, setLibraryExercises] = useState<any[]>([]);
  const [previewDayIndex, setPreviewDayIndex] = useState<number>(1);
  const [fillRestDays, setFillRestDays] = useState(false);
  const [rawParsedPlan, setRawParsedPlan] = useState<any | null>(null);

  // Autocomplete Suggestions States
  const [customSuggestions, setCustomSuggestions] = useState<any[]>([]);
  const [editSuggestions, setEditSuggestions] = useState<any[]>([]);
  const [previewSuggestions, setPreviewSuggestions] = useState<{ dayIdx: number; exIdx: number; list: any[] } | null>(null);

  const [swapSearchQuery, setSwapSearchQuery] = useState('');
  const [swapMode, setSwapMode] = useState<'ai' | 'manual'>('ai');
  const [aiSwapReason, setAiSwapReason] = useState('');
  const [aiSwapLoading, setAiSwapLoading] = useState(false);

  const [viewingExercise, setViewingExercise] = useState<any | null>(null);
  const [regeneratingPlan, setRegeneratingPlan] = useState(false);
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({ 1: true });
  const [showToolsDrawer, setShowToolsDrawer] = useState(false);

  // Manual Architect Smart Swap Modal State
  const [manualSwapTarget, setManualSwapTarget] = useState<{ dayIdx: number; exIdx: number; exercise: any } | null>(null);
  const [manualSwapQuery, setManualSwapQuery] = useState<string>('');

  // Interactive Visual Exercise Picker State
  const [showExercisePickerModal, setShowExercisePickerModal] = useState<{ dayIdx: number; exIdx?: number; target?: 'plan' | 'builder' | 'import' } | null>(null);
  const [pickerMuscle, setPickerMuscle] = useState<string>('ALL');
  const [pickerEquipment, setPickerEquipment] = useState<string>('ALL');
  const [pickerQuery, setPickerQuery] = useState<string>('');

  // Inline Live Edit Mode States (Direct Sheet Editing)
  const [isInlineEditing, setIsInlineEditing] = useState<boolean>(false);
  const [inlineSavedToast, setInlineSavedToast] = useState<boolean>(false);

  // Smart Warmup & Cooldown Routines mapped to Focus Area
  const getSmartWarmupRoutine = (focus = '', title = '') => getSmartWarmupRoutineForLang(focus, title, lang);
  const getSmartCooldownRoutine = (focus = '', title = '') => getSmartCooldownRoutineForLang(focus, title, lang);

  const handleAddWarmupToDay = async (dw: any) => {
    const routine = getSmartWarmupRoutine(dw.focusArea, dw.title);
    const dayTarget = dw.id ?? dw.dayIndex;
    try {
      for (const ex of routine) {
        await api.addCustomExercise(dayTarget, ex);
      }
      toast.show(lang === 'en' ? `🔥 Added warm-up routine to Day ${dw.dayIndex}!` : `🔥 تمت إضافة تمارين الإحماء لليوم ${dw.dayIndex} بنجاح!`);
      fetchActivePlan();
    } catch {
      toast.show(lang === 'en' ? 'Failed to add warmup routine.' : 'فشل إضافة تمارين الإحماء.');
    }
  };

  const handleAddCooldownToDay = async (dw: any) => {
    const routine = getSmartCooldownRoutine(dw.focusArea, dw.title);
    const dayTarget = dw.id ?? dw.dayIndex;
    try {
      for (const ex of routine) {
        await api.addCustomExercise(dayTarget, ex);
      }
      toast.show(lang === 'en' ? `🧊 Added recovery / cooldown routine to Day ${dw.dayIndex}!` : `🧊 تمت إضافة تمارين الاستشفاء والإطالة لليوم ${dw.dayIndex} بنجاح!`);
      fetchActivePlan();
    } catch {
      toast.show(lang === 'en' ? 'Failed to add cooldown routine.' : 'فشل إضافة تمارين الاستشفاء.');
    }
  };

  const handleShareToWhatsApp = () => {
    if (!activePlan || !activePlan.dayWorkouts) return;
    const isEn = lang === 'en';
    let text = `🦍 *${activePlan.title || 'BeastMode AI Workout Routine'}* ⚡\n`;
    text += `${isEn ? '🎯 Goal:' : '🎯 الهدف:'} ${activePlan.goal || (isEn ? 'Hypertrophy & Strength' : 'تضخيم وقوة')}\n\n`;

    activePlan.dayWorkouts.forEach((d: any) => {
      if (d.isRestDay) {
        text += `🛌 *${isEn ? `Day ${d.dayIndex}: Rest & Anabolic Recovery` : `اليوم ${d.dayIndex}: راحة واستشفاء`}*\n\n`;
      } else {
        text += `🏋️ *${isEn ? `Day ${d.dayIndex}: ${d.title}` : `اليوم ${d.dayIndex}: ${d.title}`}*\n`;
        (d.exercises || []).forEach((ex: any, idx: number) => {
          const exTitle = isEn ? (ex.name_en || ex.name) : (ex.name_ar || ex.name || ex.name_en);
          text += `  ${idx + 1}. ${exTitle} (${ex.sets} ${isEn ? 'sets' : 'جولات'} × ${ex.reps} ${isEn ? 'reps' : 'تكرار'})\n`;
        });
        text += `\n`;
      }
    });

    text += `⚡ ${isEn ? 'Generated via BeastMode AI:' : 'تم إنشاء الجدول عبر منصة BeastMode AI:'} https://new-beast-mode.vercel.app/`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      toast.show(isEn ? '✅ Workout plan copied to clipboard formatted for WhatsApp!' : '✅ تم نسخ الخطة كرسالة واتساب منسقة بنجاح!');
    }
  };

  const handleInlineUpdateExercise = async (dayIndex: number, exIndex: number, field: string, value: any) => {
    if (!activePlan) return;
    const updatedDays = [...(activePlan.dayWorkouts || activePlan.days || [])];
    const day = updatedDays.find((d: any) => d.dayIndex === dayIndex);
    if (!day || !day.exercises || !day.exercises[exIndex]) return;
    day.exercises[exIndex] = {
      ...day.exercises[exIndex],
      [field]: value,
    };
    const updatedPlan = {
      ...activePlan,
      dayWorkouts: updatedDays,
      days: updatedDays,
    };
    setActivePlan(updatedPlan);
    cacheStore.set('active_plan', updatedPlan);
    setInlineSavedToast(true);
    setTimeout(() => setInlineSavedToast(false), 1500);
    try {
      await api.updatePlanFully(activePlan.id, updatedPlan, true);
    } catch (err) {
      console.warn('Inline update error:', err);
    }
  };

  const handleInlineDeleteExercise = async (dayIndex: number, exIndex: number) => {
    if (!activePlan) return;
    const updatedDays = [...(activePlan.dayWorkouts || activePlan.days || [])];
    const day = updatedDays.find((d: any) => d.dayIndex === dayIndex);
    if (!day || !day.exercises) return;
    day.exercises.splice(exIndex, 1);
    const updatedPlan = {
      ...activePlan,
      dayWorkouts: updatedDays,
      days: updatedDays,
    };
    setActivePlan(updatedPlan);
    cacheStore.set('active_plan', updatedPlan);
    setInlineSavedToast(true);
    setTimeout(() => setInlineSavedToast(false), 1500);
    try {
      await api.updatePlanFully(activePlan.id, updatedPlan, true);
    } catch (err) {
      console.warn('Inline delete error:', err);
    }
  };

  const handleInlineAddMultipleExercises = async (dayIndex: number, exerciseItems: any[]) => {
    if (!activePlan || !Array.isArray(exerciseItems) || exerciseItems.length === 0) return;
    const updatedDays = (activePlan.dayWorkouts || activePlan.days || []).map((d: any) => ({
      ...d,
      exercises: [...(d.exercises || [])],
    }));
    const day = updatedDays.find((d: any) => d.dayIndex === dayIndex);
    if (!day) return;

    const baseId = Date.now();
    const mappedNew = exerciseItems.map((exerciseItem, idx) => ({
      id: baseId + idx,
      name: lang === 'en' ? (exerciseItem.name_en || exerciseItem.name) : (exerciseItem.name_ar || exerciseItem.name_en || exerciseItem.name),
      targetMuscle: exerciseItem.muscle_en || exerciseItem.targetMuscle || 'Chest',
      category: exerciseItem.category || 'MAIN',
      sets: exerciseItem.sets || 3,
      reps: exerciseItem.reps || '10-12',
      weight: exerciseItem.equipment_en || exerciseItem.weight || exerciseItem.equipment || 'Dumbbells',
      restSeconds: exerciseItem.restSeconds || 60,
      exerciseTips: exerciseItem.exerciseTips || exerciseItem.instructions_ar || exerciseItem.instructions_en || '',
      imageUrl: exerciseItem.image_url || exerciseItem.imageUrl || '',
      videoUrl: exerciseItem.video_url || exerciseItem.videoUrl || '',
    }));

    day.exercises = [...day.exercises, ...mappedNew];
    const updatedPlan = {
      ...activePlan,
      dayWorkouts: updatedDays,
      days: updatedDays,
    };
    setActivePlan(updatedPlan);
    cacheStore.set('active_plan', updatedPlan);
    setInlineSavedToast(true);
    setTimeout(() => setInlineSavedToast(false), 1500);
    try {
      await api.updatePlanFully(activePlan.id, updatedPlan, true);
    } catch (err) {
      console.warn('Inline batch add error:', err);
    }
  };

  const handleInlineAddExercise = async (dayIndex: number, exerciseItem: any) => {
    return handleInlineAddMultipleExercises(dayIndex, [exerciseItem]);
  };

  const [customExForm, setCustomExForm] = useState({
    name: '',
    targetMuscle: '',
    category: 'IRON',
    sets: '3',
    reps: '10-12',
    weight: 'Bodyweight',
    exerciseTips: '',
    imageUrl: '',
    videoUrl: '',
  });

  const fetchActivePlan = async () => {
    if (!cacheStore.get('active_plan')) {
      setLoading(true);
    }
    try {
      const plan = await api.getActivePlan();
      setActivePlan(plan);
      cacheStore.set('active_plan', plan);
    } catch (err: any) {
      console.error('Failed to load active plan:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLibraryOnce = async () => {
    try {
      const list = await api.getLibraryTree();
      if (list && list.length > 0) {
        setLibraryExercises(list);
      }
    } catch (err) {
      console.error('Failed to load library:', err);
    }
  };

  useEffect(() => {
    fetchActivePlan();
    fetchHistory();
    fetchLibraryOnce();
    if (localStorage.getItem('open_manual_builder') === 'true') {
      localStorage.removeItem('open_manual_builder');
      handleOpenManualBuilder(null);
    }
    const handleCloudSync = () => {
      fetchActivePlan();
      fetchHistory();
    };
    const handlePlanChanged = (e: any) => {
      if (e.detail?.activePlan) {
        setActivePlan(e.detail.activePlan);
      }
      if (e.detail?.plans) {
        setHistoryList(e.detail.plans);
      }
    };
    window.addEventListener('beast_plan_changed', handlePlanChanged);
    window.addEventListener('beast_cloud_synced', handleCloudSync);
    return () => {
      window.removeEventListener('beast_plan_changed', handlePlanChanged);
      window.removeEventListener('beast_cloud_synced', handleCloudSync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNameChange = (val: string, type: 'custom' | 'edit' | 'preview', dayIdx?: number, exIdx?: number) => {
    if (type === 'custom') {
      setCustomExForm({ ...customExForm, name: val });
      if (val.trim().length > 1) {
        const matches = libraryExercises.filter(ex => 
          (ex.name_ar && ex.name_ar.toLowerCase().includes(val.toLowerCase())) ||
          (ex.name_en && ex.name_en.toLowerCase().includes(val.toLowerCase()))
        ).slice(0, 5);
        setCustomSuggestions(matches);
      } else {
        setCustomSuggestions([]);
      }
    } else if (type === 'edit') {
      setEditingExercise({ ...editingExercise, name: val });
      if (val.trim().length > 1) {
        const matches = libraryExercises.filter(ex => 
          (ex.name_ar && ex.name_ar.toLowerCase().includes(val.toLowerCase())) ||
          (ex.name_en && ex.name_en.toLowerCase().includes(val.toLowerCase()))
        ).slice(0, 5);
        setEditSuggestions(matches);
      } else {
        setEditSuggestions([]);
      }
    } else if (type === 'preview' && dayIdx !== undefined && exIdx !== undefined) {
      handleUpdatePreviewEx(dayIdx, exIdx, 'name', val);
      if (val.trim().length > 1) {
        const matches = libraryExercises.filter(ex => 
          (ex.name_ar && ex.name_ar.toLowerCase().includes(val.toLowerCase())) ||
          (ex.name_en && ex.name_en.toLowerCase().includes(val.toLowerCase()))
        ).slice(0, 5);
        setPreviewSuggestions({ dayIdx, exIdx, list: matches });
      } else {
        setPreviewSuggestions(null);
      }
    }
  };

  const handleSelectSuggestion = (suggestion: any, type: 'custom' | 'edit' | 'preview', dayIdx?: number, exIdx?: number) => {
    const name = lang === 'en' ? (suggestion.name_en || suggestion.name_ar) : (suggestion.name_ar || suggestion.name_en);
    const targetMuscle = lang === 'en' ? (suggestion.muscle_en || suggestion.muscle_ar) : (suggestion.muscle_ar || suggestion.muscle_en);
    const tips = lang === 'en' ? (suggestion.instructions_en || suggestion.instructions_ar || '') : (suggestion.instructions_ar || suggestion.instructions_en || '');
    
    if (type === 'custom') {
      setCustomExForm({
        ...customExForm,
        name,
        targetMuscle,
        category: suggestion.category || 'IRON',
        exerciseTips: tips,
        imageUrl: suggestion.image_url || '',
        videoUrl: suggestion.video_url || '',
      });
      setCustomSuggestions([]);
    } else if (type === 'edit') {
      setEditingExercise({
        ...editingExercise,
        name,
        targetMuscle,
        category: suggestion.category || 'IRON',
        exerciseTips: tips,
        imageUrl: suggestion.image_url || '',
        videoUrl: suggestion.video_url || '',
      });
      setEditSuggestions([]);
    } else if (type === 'preview' && dayIdx !== undefined && exIdx !== undefined) {
      if (!importPreview) return;
      const updatedDays = [...importPreview.days];
      updatedDays[dayIdx].exercises[exIdx] = {
        ...updatedDays[dayIdx].exercises[exIdx],
        name,
        targetMuscle,
        exerciseTips: tips,
        imageUrl: suggestion.image_url || '',
        videoUrl: suggestion.video_url || '',
      };
      setImportPreview({ ...importPreview, days: updatedDays });
    }
  };

  const getDayName = (index: number) => getDayNameForLang(index, lang);
  const getRestTime = (ex: any) => getRestTimeForLang(ex, lang);
  const getEstimatedDuration = (dw: any) => getEstimatedDurationForLang(dw, lang);

  const toggleDayExpanded = (dayIndex: number) => {
    setExpandedDays(prev => ({
      ...prev,
      [dayIndex]: !prev[dayIndex]
    }));
  };

  const handleRegeneratePlan = async () => {
    setRegeneratingPlan(true);
    try {
      const profile = await api.getProfile();
      const isComplete = profile && profile.fitnessGoal && profile.fitnessLevel && profile.daysPerWeek;
      if (!isComplete) {
        toast.show(lang === 'en' ? 'Please complete your profile first.' : 'يرجى إكمال ملفك الشخصي أولاً.');
        onNavigate('profile');
        return;
      }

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

      toast.show(lang === 'en' ? 'Plan regenerated successfully!' : 'تم إعادة توليد خطتك الرياضية بنجاح!');
      fetchActivePlan();
    } catch (err: any) {
      toast.show(err.message || (lang === 'en' ? 'Failed to regenerate plan.' : 'فشل إعادة توليد الخطة الرياضية.'));
    } finally {
      setRegeneratingPlan(false);
    }
  };

  const handleStartWorkoutSession = (dw: any) => {
    if (!dw.exercises || dw.exercises.length === 0) {
      toast.show(lang === 'en' ? 'This day has no exercises to perform.' : 'لا توجد تمارين مضافة في هذا اليوم.');
      return;
    }
    startSession(dw);
  };

  const handlePrintWorkoutPlan = () => {
    if (activePlan?.dayWorkouts) {
      const allOpen: Record<number, boolean> = {};
      activePlan.dayWorkouts.forEach((dw: any) => {
        allOpen[dw.dayIndex] = true;
      });
      setExpandedDays(allOpen);
    }
    setTimeout(() => {
      window.print();
    }, 150);
  };

  useEffect(() => {
    fetchActivePlan();
    fetchLibraryOnce();
  }, []);



  const applyRestDaysFilling = (basePlan: any, shouldFill: boolean) => {
    if (!basePlan) return null;
    const planCopy = JSON.parse(JSON.stringify(basePlan));
    if (shouldFill) {
      const days = [...planCopy.days];
      for (let i = 1; i <= 7; i++) {
        if (!days.find((d: any) => d.dayIndex === i)) {
          days.push({
            dayIndex: i,
            title: lang === 'en' ? `Day ${i} (${getDayName(i)}): Rest Day` : `اليوم ${i} (${getDayName(i)}): يوم راحة واستشفاء`,
            focusArea: lang === 'en' ? 'Rest & Recovery' : 'راحة واستشفاء',
            isRestDay: true,
            exercises: []
          });
        }
      }
      days.sort((a: any, b: any) => a.dayIndex - b.dayIndex);
      planCopy.days = days;
    }
    return planCopy;
  };

  const handleToggleFillRestDays = (checked: boolean) => {
    setFillRestDays(checked);
    if (rawParsedPlan) {
      const processed = applyRestDaysFilling(rawParsedPlan, checked);
      setImportPreview(processed);
      if (processed && processed.days.length > 0) {
        const hasCurrentTab = processed.days.some((d: any) => d.dayIndex === previewDayIndex);
        if (!hasCurrentTab) {
          setPreviewDayIndex(processed.days[0].dayIndex);
        }
      }
    }
  };

  const handleSmartFillPreviewEx = async (dayIdx: number, exIdx: number) => {
    if (!importPreview) return;
    const exName = importPreview.days[dayIdx].exercises[exIdx].name;
    if (!exName.trim()) {
      toast.show(lang === 'en' ? 'Please enter an exercise name first.' : 'يرجى إدخال اسم التمرين أولاً.');
      return;
    }

    const match = await api.matchExerciseDatabase(exName);

    if (match) {
      const matchedName = lang === 'en' ? (match.name_en || match.name_ar) : (match.name_ar || match.name_en);
      const matchedMuscle = lang === 'en' ? (match.muscle_en || match.muscle_ar) : (match.muscle_ar || match.muscle_en);
      const matchedTips = lang === 'en' ? (match.instructions_en || match.instructions_ar || '') : (match.instructions_ar || match.instructions_en || '');
      
      const updatedDays = [...importPreview.days];
      updatedDays[dayIdx].exercises[exIdx] = {
        ...updatedDays[dayIdx].exercises[exIdx],
        name: matchedName,
        targetMuscle: matchedMuscle,
        exerciseTips: matchedTips,
        imageUrl: match.image_url || match.gif_url || '',
        videoUrl: match.video_url || '',
        matchedCatalogId: match.id ?? matchedName,
        matchStatus: 'matched',
      };
      setImportPreview({ ...importPreview, days: updatedDays });
    } else {
      toast.show(lang === 'en' 
        ? 'No matching exercise found in our database.' 
        : 'لم يتم العثور على تمرين مطابق في قاعدة البيانات.');
    }
  };

  const handleApplyInlineChip = (dayIdx: number, exIdx: number, suggestion: ExerciseMatchSuggestion) => {
    if (!importPreview) return;
    const updatedDays = importPreview.days.map((d: any, dI: number) =>
      dI !== dayIdx
        ? d
        : {
            ...d,
            exercises: (d.exercises || []).map((ex: any, eI: number) =>
              eI !== exIdx
                ? ex
                : {
                    ...ex,
                    originalName: ex.originalName || ex.name,
                    name: suggestion.name,
                    targetMuscle: suggestion.targetMuscle,
                    weight: ex.weight && ex.weight !== 'As comfortable' ? ex.weight : suggestion.equipment,
                    category: ex.category || suggestion.category,
                    exerciseTips: suggestion.exerciseTips || ex.exerciseTips || '',
                    imageUrl: suggestion.imageUrl,
                    videoUrl: suggestion.videoUrl,
                    matchedCatalogId: suggestion.id,
                    matchStatus: 'matched',
                  }
            ),
          }
    );
    setImportPreview({ ...importPreview, days: updatedDays });
  };

  const handleRevertOriginalName = (dayIdx: number, exIdx: number) => {
    if (!importPreview) return;
    const updatedDays = importPreview.days.map((d: any, dI: number) =>
      dI !== dayIdx
        ? d
        : {
            ...d,
            exercises: (d.exercises || []).map((ex: any, eI: number) =>
              eI !== exIdx
                ? ex
                : {
                    ...ex,
                    name: ex.originalName || ex.name,
                    matchedCatalogId: undefined,
                    imageUrl: '',
                    matchStatus: 'review',
                  }
            ),
          }
    );
    setImportPreview({ ...importPreview, days: updatedDays });
  };

  const handleAutoMatchAllPreview = async () => {
    if (!importPreview) return;
    const catalog = libraryExercises.length > 0 ? libraryExercises : await api.getLibraryTree().catch(() => []);
    if (!catalog.length) return;
    const enriched = enrichParsedPlanWithCatalog(importPreview, catalog, lang);
    setImportPreview(enriched);
    toast.success(
      lang === 'en'
        ? `Matched ${enriched.matchStats.matched}/${enriched.matchStats.total} exercises with library! ⚡`
        : `تمت مطابقة ${enriched.matchStats.matched} من ${enriched.matchStats.total} تمرين مع المكتبة تلقائياً! ⚡`
    );
  };

  const handleOpenLibraryPickerForDay = (day: { title?: string; focusArea?: string }, dayIdx: number, target: 'plan' | 'import' = 'plan', exIdx?: number) => {
    setPickerMuscle(inferPrimaryMuscleFromDay(day));
    setPickerEquipment('ALL');
    setPickerQuery('');
    setShowExercisePickerModal({ dayIdx, exIdx, target });
  };

  const handleSmartFillActiveEx = async (ex: any) => {
    const match = await api.matchExerciseDatabase(ex.name);

    if (match) {
      const matchedName = lang === 'en' ? (match.name_en || match.name_ar) : (match.name_ar || match.name_en);
      const matchedMuscle = lang === 'en' ? (match.muscle_en || match.muscle_ar) : (match.muscle_ar || match.muscle_en);
      const matchedTips = lang === 'en' ? (match.instructions_en || match.instructions_ar || '') : (match.instructions_ar || match.instructions_en || '');
      
      try {
        await api.updateExercise(ex.id, {
          ...ex,
          name: matchedName,
          targetMuscle: matchedMuscle,
          exerciseTips: matchedTips,
          imageUrl: match.image_url || match.gif_url || null,
          videoUrl: match.video_url || null
        });
        toast.show(lang === 'en' 
          ? `Matched: "${matchedName}"! Exercise details, image, and video updated.` 
          : `تمت المطابقة مع: "${matchedName}"! تم تحديث التفاصيل، الصورة، والفيديو بنجاح.`);
        fetchActivePlan();
      } catch {
        toast.show(lang === 'en' ? 'Failed to update exercise details.' : 'فشل تحديث تفاصيل التمرين.');
      }
    } else {
      toast.show(lang === 'en' 
        ? 'No matching exercise found in our database.' 
        : 'لم يتم العثور على تمرين مطابق في قاعدة البيانات.');
    }
  };

  const getSelectedDay = () => {
    if (!activePlan) return null;
    return activePlan.dayWorkouts.find((dw: any) => dw.dayIndex === selectedDayIndex);
  };

  const handleFetchAlternatives = async (exerciseId: number) => {
    setSwapExerciseId(exerciseId);
    setSwapMode('ai');
    setAiSwapReason('');
    setSwapSearchQuery('');
    setAlternativesLoading(true);
    try {
      const list = await api.getAlternatives(exerciseId);
      setAlternativesList(list || []);
    } catch {
      toast.show(lang === 'en' ? 'Failed to fetch alternative exercises.' : 'فشل جلب التمارين البديلة.');
    } finally {
      setAlternativesLoading(false);
    }
  };

  const getFilteredSwapOptions = () => {
    if (!swapSearchQuery.trim()) {
      return alternativesList;
    }
    const q = swapSearchQuery.toLowerCase().trim();
    return libraryExercises.filter((item: any) => 
      (item.name_en && item.name_en.toLowerCase().includes(q)) ||
      (item.name_ar && item.name_ar.toLowerCase().includes(q))
    ).slice(0, 20);
  };

  const handleSwapExercise = async (newEx: any) => {
    if (!swapExerciseId) return;
    try {
      await api.updateExercise(swapExerciseId, {
        name: newEx.name_ar || newEx.name_en,
        targetMuscle: newEx.muscle_ar || newEx.muscle_en,
        category: newEx.category || 'IRON',
        sets: 3,
        reps: '8-12',
        weight: 'Bodyweight',
        exerciseTips: newEx.instructions_ar || newEx.instructions_en || '',
        imageUrl: newEx.image_url || null,
        videoUrl: newEx.video_url || null
      });
      setSwapExerciseId(null);
      fetchActivePlan();
    } catch {
      toast.show(lang === 'en' ? 'Failed to swap exercise.' : 'فشل استبدال التمرين.');
    }
  };

  const handleAISwapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!swapExerciseId || !aiSwapReason.trim()) return;
    setAiSwapLoading(true);
    try {
      const res = await api.swapExerciseAI(swapExerciseId, aiSwapReason, lang);
      if (res.success) {
        toast.show(lang === 'en'
          ? `Successfully swapped with: "${res.exercise.name}"!\n\nAI Explanation: ${res.explanation}`
          : `تم الاستبدال بنجاح بـ: "${res.exercise.name}"!\n\nتفسير الذكاء الاصطناعي: ${res.explanation}`
        );
        setSwapExerciseId(null);
        setAiSwapReason('');
        fetchActivePlan();
      }
    } catch (err: any) {
      toast.show(err.message || (lang === 'en' ? 'AI Swap failed.' : 'فشل التبديل الذكي بالذكاء الاصطناعي.'));
    } finally {
      setAiSwapLoading(false);
    }
  };

  const handleEditExerciseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateExercise(editingExercise.id, editingExercise);
      
      // Update local React state immediately so UI refreshes without race condition
      setActivePlan((prevPlan: any) => {
        if (!prevPlan) return prevPlan;
        const days = (prevPlan.dayWorkouts || prevPlan.days || []).map((dw: any) => ({
          ...dw,
          exercises: (dw.exercises || []).map((ex: any) =>
            (editingExercise.id !== undefined && ex.id !== undefined && String(ex.id) === String(editingExercise.id)) ||
            (ex.name && editingExercise.name && ex.name.toLowerCase().trim() === editingExercise.name.toLowerCase().trim() && dw.dayIndex === selectedDayIndex)
              ? { ...ex, ...editingExercise }
              : ex
          )
        }));
        const updated = {
          ...prevPlan,
          dayWorkouts: days,
          days,
          updatedAt: new Date().toISOString()
        };
        cacheStore.set('active_plan', updated);
        return updated;
      });

      setEditingExercise(null);
      fetchActivePlan();
    } catch {
      toast.show(lang === 'en' ? 'Failed to update exercise.' : 'فشل تعديل تفاصيل التمرين.');
    }
  };

  const handleDeleteExercise = async (id: number) => {
    const confirmMsg = lang === 'en' ? 'Are you sure you want to delete this exercise?' : 'هل أنت متأكد من حذف هذا التمرين من جدولك؟';
    if (!(await confirmAction(confirmMsg))) return;
    try {
      await api.deleteExercise(id);
      fetchActivePlan();
    } catch {
      toast.show(lang === 'en' ? 'Failed to delete exercise.' : 'فشل حذف التمرين.');
    }
  };

  const handleAddCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const day = getSelectedDay();
    if (!day) return;
    const dayTarget = day.id ?? day.dayIndex;
    try {
      await api.addCustomExercise(dayTarget, customExForm);
      setAddingCustom(false);
      setCustomExForm({
        name: '',
        targetMuscle: '',
        category: 'IRON',
        sets: '3',
        reps: '10-12',
        weight: 'Bodyweight',
        exerciseTips: '',
        imageUrl: '',
        videoUrl: '',
      });
      fetchActivePlan();
    } catch {
      toast.show(lang === 'en' ? 'Failed to add custom exercise.' : 'فشل إضافة التمرين المخصص.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileLoading(true);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const fileBase64 = event.target?.result as string;
        // Request structured plan preview (third arg is lang, fourth arg is preview=true)
        const previewPlan = await api.importFilePlan(fileBase64, file.name, lang, true);
        setRawParsedPlan(previewPlan);
        const processed = applyRestDaysFilling(previewPlan, fillRestDays);
        setImportPreview(processed);
        setPreviewDayIndex(previewPlan.days[0]?.dayIndex || 1);
      } catch (err: any) {
        toast.show(err.message || (lang === 'en' ? 'Failed to parse file.' : 'فشل تحليل وقراءة ملف الجدول المرفق.'));
      } finally {
        setFileLoading(false);
      }
    };
    reader.onerror = () => {
      toast.show(lang === 'en' ? 'Failed to read file' : 'فشل قراءة الملف من جهازك.');
      setFileLoading(false);
    };
    
    reader.readAsDataURL(file);
  };

  const handleImportBulk = async () => {
    if (!importListText.trim()) return;
    setImportLoading(true);
    try {
      // Request structured plan preview (second arg is lang, third arg is preview=true)
      const previewPlan = await api.importBulkPlan(importListText, lang, true);
      setRawParsedPlan(previewPlan);
      const processed = applyRestDaysFilling(previewPlan, fillRestDays);
      setImportPreview(processed);
      setPreviewDayIndex(previewPlan.days[0]?.dayIndex || 1);
    } catch (err: any) {
      toast.show(err.message || (lang === 'en' ? 'Failed to import bulk plan.' : 'فشل استيراد الجدول المجمع وتحليله.'));
    } finally {
      setImportLoading(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview) return;
    setImportLoading(true);
    try {
      const plan = await api.saveStructuredPlan(importPreview, lang);
      setActivePlan(plan);
      setShowImport(false);
      setImportPreview(null);
      setImportListText('');
      setSelectedDayIndex(1);
    } catch (err: any) {
      toast.show(err.message || (lang === 'en' ? 'Failed to save imported plan.' : 'فشل حفظ وتفعيل الجدول المستورد.'));
    } finally {
      setImportLoading(false);
    }
  };

  const handleUpdatePreviewEx = (dayIdx: number, exIdx: number, field: string, value: any) => {
    if (!importPreview) return;
    const updatedDays = [...importPreview.days];
    updatedDays[dayIdx].exercises[exIdx] = {
      ...updatedDays[dayIdx].exercises[exIdx],
      [field]: value
    };
    setImportPreview({
      ...importPreview,
      days: updatedDays
    });
  };

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await api.getPlanHistory();
      setHistoryList(res || []);
    } catch {
      toast.show(lang === 'en' ? 'Failed to fetch history.' : 'فشل جلب سجل الخطط السابقة.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleActivatePlan = async (id: number) => {
    try {
      const plan = await api.activateHistoricalPlan(id);
      setActivePlan(plan);
      setShowHistory(false);
      setSelectedDayIndex(1);
    } catch {
      toast.show(lang === 'en' ? 'Failed to activate plan.' : 'فشل تفعيل هذا البرنامج الرياضي.');
    }
  };

  const handleOpenManualBuilder = (planToLoad?: any) => {
    let plan = planToLoad;
    if (planToLoad === undefined) {
      plan = cacheStore.get('active_plan') || activePlan;
    }

    setManualEditingPlanId(plan ? (plan.id || null) : null);

    if (plan) {
      setManualTitle(plan.title || (lang === 'en' ? 'My Custom Workout Routine' : 'جدولي التدريبي المخصص'));
      const sourceDays = (plan.dayWorkouts && plan.dayWorkouts.length > 0)
        ? plan.dayWorkouts
        : ((plan.days && plan.days.length > 0) ? plan.days : []);
      if (sourceDays.length > 0) {
        setManualDays(sourceDays.map((d: any, idx: number) => {
          const exercises = (d.exercises || []).map((ex: any, eIdx: number) => {
            const rawCat = ex.category ? String(ex.category).trim().toUpperCase() : '';
            const cat = (rawCat === 'WARMUP' || rawCat === 'WARM_UP' || rawCat === 'WARM-UP' || (rawCat === '' && ex.name && (ex.name.includes('إحماء') || ex.name.toLowerCase().includes('warmup') || ex.name.toLowerCase().includes('warm-up'))))
              ? 'WARMUP'
              : (rawCat === 'COOLDOWN' || rawCat === 'RECOVERY' || rawCat === 'STRETCH' || (rawCat === '' && ex.name && (ex.name.includes('استشفاء') || ex.name.includes('إطالة'))))
              ? 'COOLDOWN'
              : (rawCat === 'SUPERSET' || rawCat === 'DROIPSET')
              ? 'SUPERSET'
              : (rawCat === 'CARDIO' || rawCat === 'HIIT')
              ? 'CARDIO'
              : 'MAIN';

            const rawReps = String(ex.reps || '');
            const isTimed = ex.isTimed !== undefined
              ? !!ex.isTimed
              : (rawReps.includes('s') || rawReps.includes('m') || rawReps.includes('sec') || rawReps.includes('ثانية') || rawReps.includes('دقيقة'));

            // Normalize target muscle
            const targetMuscle = normalizeTargetMuscle(ex.targetMuscle || 'Chest');

            // Normalize weight/equipment
            const weight = normalizeEquipment(ex.weight || 'Bodyweight');

            // Normalize rest seconds
            let restSeconds = ex.restSeconds ? parseInt(String(ex.restSeconds)) : 60;
            if (!ex.restSeconds && ex.exerciseTips) {
              const match = String(ex.exerciseTips).match(/(\d+)\s*(ثانية|ثواني|sec|s)/i);
              if (match) restSeconds = parseInt(match[1]) || 60;
            }

            return {
              id: ex.id || (Date.now() + idx * 100 + eIdx),
              name: ex.name || '',
              targetMuscle,
              category: cat,
              isTimed,
              sets: parseInt(String(ex.sets)) || 3,
              reps: ex.reps || (isTimed ? '45s' : '10-12'),
              weight,
              restSeconds,
              exerciseTips: typeof ex.exerciseTips === 'string' ? ex.exerciseTips : (typeof ex.exerciseTips === 'object' && ex.exerciseTips !== null ? JSON.stringify(ex.exerciseTips) : String(ex.exerciseTips || '')),
              imageUrl: ex.imageUrl || '',
              videoUrl: ex.videoUrl || '',
            };
          });

          return {
            dayIndex: d.dayIndex || idx + 1,
            title: d.title || (lang === 'en' ? `Day ${idx + 1}` : `اليوم ${idx + 1}`),
            focusArea: d.focusArea || '',
            isRestDay: !!d.isRestDay,
            exercises,
          };
        }));
      }
    } else {
      setManualTitle(lang === 'en' ? 'New Custom Workout Routine' : 'جدولي التدريبي الجديد');
      setManualDays(createDefault7Days(lang));
    }
    setManualActiveDayIdx(1);
    setShowManualBuilder(true);
  };

  const handleSelectPresetPlan = async (plan: PresetPlan, openManualBuilder?: boolean) => {
    const planId = Date.now();
    const structuredPlan = {
      id: planId,
      title: lang === 'en' ? plan.title_en : plan.title_ar,
      active: true,
      dayWorkouts: plan.days.map((d) => ({
        dayIndex: d.dayIndex,
        title: d.title,
        focusArea: d.focusArea,
        isRestDay: d.isRestDay,
        exercises: d.exercises.map((ex) => ({
          name: ex.name,
          targetMuscle: ex.targetMuscle,
          category: ex.category || 'IRON',
          sets: ex.sets || 3,
          reps: ex.reps || '10-12',
          weight: ex.weight || 'Bodyweight',
          exerciseTips: ex.exerciseTips || '',
          imageUrl: ex.imageUrl || null,
          videoUrl: ex.videoUrl || null,
        })),
      })),
      days: plan.days.map((d) => ({
        dayIndex: d.dayIndex,
        title: d.title,
        focusArea: d.focusArea,
        isRestDay: d.isRestDay,
        exercises: d.exercises.map((ex) => ({
          name: ex.name,
          targetMuscle: ex.targetMuscle,
          category: ex.category || 'IRON',
          sets: ex.sets || 3,
          reps: ex.reps || '10-12',
          weight: ex.weight || 'Bodyweight',
          exerciseTips: ex.exerciseTips || '',
          imageUrl: ex.imageUrl || null,
          videoUrl: ex.videoUrl || null,
        })),
      })),
    };

    if (openManualBuilder) {
      setManualEditingPlanId(planId);
      setManualTitle(structuredPlan.title);
      setManualDays(structuredPlan.days.map((d) => ({
        dayIndex: d.dayIndex,
        title: d.title,
        focusArea: d.focusArea,
        isRestDay: d.isRestDay,
        exercises: d.exercises.map((ex) => ({
          name: ex.name,
          targetMuscle: ex.targetMuscle,
          category: ex.category || 'IRON',
          sets: ex.sets || 3,
          reps: ex.reps || '10-12',
          weight: ex.weight || 'Bodyweight',
          exerciseTips: ex.exerciseTips || '',
          imageUrl: ex.imageUrl || '',
          videoUrl: ex.videoUrl || '',
        })),
      })));
      setManualActiveDayIdx(1);
      setShowPresetPlansModal(false);
      setShowManualBuilder(true);
      return;
    }

    setLoading(true);
    try {
      const saved = await api.saveStructuredPlan(structuredPlan, lang);
      setActivePlan(saved);
      cacheStore.set('active_plan', saved);
      setShowPresetPlansModal(false);
      setSelectedDayIndex(1);
      await fetchHistory();
      await fetchActivePlan();
      toast.show(
        lang === 'en'
          ? `🎉 Successfully activated: "${plan.title_en}"!`
          : `🎉 تم تفعيل جدول: "${plan.title_ar}" بنجاح كخطتك الحالية!`
      );
    } catch (err: any) {
      toast.show(err.message || (lang === 'en' ? 'Failed to apply preset plan.' : 'فشل تفعيل الخطة الجاهزة.'));
    } finally {
      setLoading(false);
    }
  };

  const handleUpgradePlan = async () => {
    const isEn = lang === 'en';
    const confirmMsg = isEn
      ? 'AI will review your achievements and generate a brand new progressive routine. Do you want to start?'
      : 'سيقوم الذكاء الاصطناعي بمراجعة إنجازاتك المسجلة وتوليد جدول متطور وجديد كلياً. هل تود البدء؟';
    if (!(await confirmAction(confirmMsg))) return;
    setLoading(true);
    try {
      const res = await api.upgradePlan(lang);
      const successMsg = isEn
        ? `Congratulations! Your adherence rate was ${res.completionRate.toFixed(1)}%. Upgraded plan generated successfully!`
        : `مبروك! نسبة التزامك بالجدول السابق بلغت ${res.completionRate.toFixed(1)}%. تم توليد نسختك المطورة بنجاح.`;
      toast.show(successMsg);
      fetchActivePlan();
    } catch (err: any) {
      const errMsg = isEn
        ? (err.message || 'Upgrade failed. Make sure you have logged some exercise progress first.')
        : (err.message || 'فشل الترقية. تأكد من تسجيل تقدمك في التمارين أولاً.');
      toast.show(errMsg);
    } finally {
      setLoading(false);
    }
  };

  // Cortisol & CNS Neurological Stress Engine
  const getCortisolAndCnsMetrics = (dw: any) => {
    if (dw.isRestDay) {
      return {
        score: 18,
        level: 'LOW',
        badgeText: lang === 'en' ? 'Cortisol: 18% (Anabolic Recovery 🟢)' : 'الكورتيزول: 18% (استشفاء بنائي 🟢)',
        shortLabel: lang === 'en' ? 'Cortisol: 18% 🟢' : 'الكورتيزول: 18% 🟢',
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.12)',
        border: 'rgba(16, 185, 129, 0.35)',
        title: lang === 'en' ? 'Rest & Hormonal Rebound' : 'يوم راحة واستشفاء هرموني كامل',
        cnsLoad: lang === 'en' ? 'Low CNS Load (10%)' : 'إجهاد عصبي منخفض (10%)',
        recoveryTime: lang === 'en' ? 'Active Rebound' : 'استشفاء فوري',
        recommendation: lang === 'en'
          ? 'Deep sleep (8h), hydration, and balanced whole foods to suppress stress hormones and maximize growth hormone secretion.'
          : 'نوم عميق (8 ساعات)، ترطيب مستمر، وأغذية متوازنة لخفض هرمونات التوتر وتعزيز إفراز هرمون النمو البنائي.',
        supplements: lang === 'en' ? 'Magnesium Glycinate + Deep Hydration' : 'مغنيسيوم جلايسينات + ترطيب عميق',
      };
    }

    const focus = (dw.focusArea || dw.title || '').toLowerCase();
    const exNames = (dw.exercises || []).map((e: any) => (e.name || '').toLowerCase()).join(' ');
    const isHeavyLegsOrDeadlift = focus.includes('leg') || focus.includes('أرجل') || focus.includes('قرفصاء') || focus.includes('squat') || focus.includes('deadlift') || exNames.includes('squat') || exNames.includes('deadlift') || exNames.includes('leg press');
    const isHeavyUpper = focus.includes('chest') || focus.includes('صدر') || focus.includes('back') || focus.includes('ظهر') || focus.includes('push') || focus.includes('pull') || focus.includes('سحب') || focus.includes('دفع');

    if (isHeavyLegsOrDeadlift) {
      return {
        score: 88,
        level: 'HIGH',
        badgeText: lang === 'en' ? 'Cortisol: 88% (High CNS Tax 🔴)' : 'الكورتيزول: 88% (إجهاد عصبي مرتفع 🔴)',
        shortLabel: lang === 'en' ? 'Cortisol: 88% 🔴' : 'الكورتيزول: 88% 🔴',
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.12)',
        border: 'rgba(239, 68, 68, 0.35)',
        title: lang === 'en' ? 'Heavy Compound / High CNS Stress' : 'تمرين مركب شاق وإجهاد عصبي مرتفع',
        cnsLoad: lang === 'en' ? 'High CNS Stress (88%)' : 'إجهاد عصبي وجهازي عالي (88%)',
        recoveryTime: lang === 'en' ? '48 - 72 Hours' : '48 - 72 ساعة استشفاء',
        recommendation: lang === 'en'
          ? 'Heavy spinal loading triggers high systemic cortisol. Drink intra-workout fast carbs (30-40g) to blunt cortisol spikes and take Magnesium before bed.'
          : 'الأوزان المركبة ترفع الكورتيزول والإجهاد العصبي. اشرب كارب سريع (30-40 جم Intra-workout) لكبح الكورتيزول فورياً، وتناول المغنيسيوم ليلاً.',
        supplements: lang === 'en' ? 'Intra-workout Carbs + Ashwagandha + Magnesium' : 'كارب سريع أثناء التمرين + أشواغاندا + مغنيسيوم',
      };
    } else if (isHeavyUpper) {
      return {
        score: 64,
        level: 'MODERATE',
        badgeText: lang === 'en' ? 'Cortisol: 64% (Optimal Hypertrophy 🟡)' : 'الكورتيزول: 64% (تضخيم متوازن 🟡)',
        shortLabel: lang === 'en' ? 'Cortisol: 64% 🟡' : 'الكورتيزول: 64% 🟡',
        color: '#f59e0b',
        bg: 'rgba(245, 158, 11, 0.12)',
        border: 'rgba(245, 158, 11, 0.35)',
        title: lang === 'en' ? 'Optimal Hypertrophy Load' : 'تحفيز تضخيم عضلي متوازن',
        cnsLoad: lang === 'en' ? 'Moderate CNS Stress (64%)' : 'إجهاد عصبي معتدل (64%)',
        recoveryTime: lang === 'en' ? '36 - 48 Hours' : '36 - 48 ساعة استشفاء',
        recommendation: lang === 'en'
          ? 'Stimulates muscle protein synthesis with controlled hormonal stress. Consume protein + complex carbs within 60 mins post-workout.'
          : 'تحفيز بنائي مثالي مع تحكم هرموني مستقر. تناول وجبة بروتين وكارب معقد خلال 60 دقيقة بعد التمرين لدعم التخليق العضلي.',
        supplements: lang === 'en' ? 'Whey Protein + Creatine + Vitamin C' : 'بروتين مصل اللبن + كرياتين + فيتامين C',
      };
    } else {
      return {
        score: 38,
        level: 'LOW',
        badgeText: lang === 'en' ? 'Cortisol: 38% (Low CNS Stress 🟢)' : 'الكورتيزول: 38% (إجهاد عصبي خفيف 🟢)',
        shortLabel: lang === 'en' ? 'Cortisol: 38% 🟢' : 'الكورتيزول: 38% 🟢',
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.12)',
        border: 'rgba(16, 185, 129, 0.35)',
        title: lang === 'en' ? 'Isolation / Active Hypertrophy' : 'تمارين عزل واستشفاء سريع',
        cnsLoad: lang === 'en' ? 'Low CNS Stress (38%)' : 'إجهاد عصبي خفيف (38%)',
        recoveryTime: lang === 'en' ? '24 Hours' : '24 ساعة استشفاء',
        recommendation: lang === 'en'
          ? 'Minimal central fatigue with localized muscle pump. Rapid recovery window.'
          : 'إجهاد جهازي طفيف مع ضخ دم موضعي ممتاز. الاستشفاء العصبي سريع وسهل.',
        supplements: lang === 'en' ? 'Hydration + Electrolytes + EAAs' : 'ترطيب + أملاح إلكترولايت + أحماض أمينية',
      };
    }
  };

  return (
    <div style={{ padding: '20px 0' }}>
      {regeneratingPlan && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(5, 7, 16, 0.95)', zIndex: 2000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '20px' }}>
          <div style={{ fontSize: '48px', animation: 'spin 2s linear infinite' }}>🔄</div>
          <h2 style={{ fontSize: '20px', fontWeight: '800' }}>
            {lang === 'en' ? 'Building your personalized plan...' : 'جاري بناء جدولك الرياضي المخصص...'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
            {lang === 'en' ? 'Tailoring exercises based on your profile.' : 'نقوم بتوزيع التمارين والأدوات لتناسب ملفك الشخصي.'}
          </p>
        </div>
      )}

      {/* Title & Action Panel */}
      <PlanToolsHeader
        lang={lang}
        activePlan={activePlan}
        historyCount={historyList.length}
        showToolsDrawer={showToolsDrawer}
        setShowToolsDrawer={setShowToolsDrawer}
        onStartTodayWorkout={handleStartWorkoutSession}
        onOpenManualBuilder={() => handleOpenManualBuilder()}
        onOpenPresetPlans={() => setShowPresetPlansModal(true)}
        onOpenMultiPlan={() => { fetchHistory(); setShowMultiPlanModal(true); }}
        onRegeneratePlan={handleRegeneratePlan}
        onUpgradePlan={handleUpgradePlan}
        onOpenImport={() => setShowImport(true)}
        onOpenHistory={() => { setShowHistory(true); fetchHistory(); }}
        onShareWhatsApp={handleShareToWhatsApp}
        onPrintPlan={handlePrintWorkoutPlan}
        labels={{ importBtn: t.importBtn, historyBtn: t.historyBtn }}
      />

      {loading && (
        <div style={{ textAlign: 'center', padding: '50px', fontSize: '18px' }}>
          {lang === 'en' ? 'Loading workout schedule...' : 'جاري تحميل جدول التمارين...'}
        </div>
      )}

      {!loading && !activePlan && (
        <div className="glass-panel text-center" style={{ padding: '40px', maxWidth: '500px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center' }}>
          <AlertCircle size={48} color="var(--danger)" style={{ opacity: 0.8 }} />
          <h3>{lang === 'en' ? 'No Active Plan Found' : 'لا يوجد جدول رياضي نشط'}</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            {lang === 'en' 
              ? 'You have not configured a workout routine yet. You can design one manually or let AI generate it!' 
              : 'لم تقم بتهيئة جدول تمارينك الرياضية بعد. يمكنك تصميمه يدوياً بالكامل أو توليده بالذكاء الاصطناعي!'}
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button onClick={() => setShowManualBuilder(true)} className="glow-btn">
              {lang === 'en' ? 'Design Plan Manually ✍️' : 'تصميم جدول يدوي ✍️'}
            </button>
            <button onClick={() => onNavigate('dashboard')} className="secondary-btn">
              {lang === 'en' ? 'Generate with AI ⚡' : 'توليد بالذكاء الاصطناعي ⚡'}
            </button>
          </div>
        </div>
      )}

      {!loading && activePlan && (
        <div className="animated-fade" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Accordion List of Days */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {activePlan.dayWorkouts.map((dw: any) => {
              const isExpanded = expandedDays[dw.dayIndex] ?? false;
              const dayLabel = `${getDayName(dw.dayIndex)} – ${dw.title.split(' - ')[1] || dw.title.split(': ')[1] || dw.title}`;
              const duration = getEstimatedDuration(dw);
              const cort = getCortisolAndCnsMetrics(dw);

              return (
                <div key={dw.id} className="glass-panel day-workout-card" style={{ padding: '0', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                  {/* Accordion Header */}
                  <div
                    onClick={() => toggleDayExpanded(dw.dayIndex)}
                    style={{
                      padding: '16px 20px', flexWrap: 'wrap', gap: '12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      background: isExpanded ? 'rgba(255,255,255,0.03)' : 'transparent',
                      borderBottom: isExpanded ? '1px solid var(--border-color)' : 'none',
                      transition: 'background 0.2s',
                    }}
                  >
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                        <span>🗓️</span>
                        <span>{dayLabel}</span>
                      </h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px', flexWrap: 'wrap' }}>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                          🎯 {dw.focusArea} | ⏱️ {duration}
                        </span>
                        <span
                          style={{
                            background: cort.bg,
                            color: cort.color,
                            border: `1px solid ${cort.border}`,
                            borderRadius: '6px',
                            padding: '2px 8px',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          🩸 {cort.shortLabel}
                        </span>
                      </div>
                    </div>

                    <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                      {!dw.isRestDay && (
                        <>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartWorkoutSession(dw);
                            }}
                            className="glow-btn"
                            style={{
                              padding: '6px 14px',
                              fontSize: '11.5px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontWeight: '800',
                              borderRadius: '8px',
                            }}
                          >
                            <span>⚡</span>
                            <span>{lang === 'en' ? 'Start Workout' : 'ابدأ التمرين'}</span>
                            <span>⚡</span>
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDayIndex(dw.dayIndex);
                              handleOpenLibraryPickerForDay(dw, dw.dayIndex - 1, 'plan');
                            }}
                            className="secondary-btn"
                            style={{ padding: '6px 12px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px', borderColor: 'rgba(16, 185, 129, 0.35)', color: 'var(--primary)' }}
                            title={lang === 'en' ? 'Pick multiple exercises from the 4,100+ library' : 'اختيار عدة تمارين من مكتبة +4,100 تمرين دفعة واحدة'}
                          >
                            <Plus size={12} />
                            <span>{lang === 'en' ? 'Add from Library' : 'من المكتبة +'}</span>
                          </button>
                        </>
                      )}
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </div>

                  {/* Accordion Content */}
                  {isExpanded && (
                    <div style={{ padding: '24px' }}>
                      {/* Cortisol & CNS Stress Panel */}
                      <div
                        className="glass-panel"
                        style={{
                          padding: '14px 18px',
                          borderRadius: '14px',
                          border: `1px solid ${cort.border}`,
                          background: `linear-gradient(135deg, ${cort.bg}, rgba(255,255,255,0.01))`,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                          marginBottom: '16px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '18px' }}>🩸</span>
                            <div>
                              <h4 style={{ fontSize: '13.5px', fontWeight: '800', margin: 0, color: cort.color }}>
                                {lang === 'en' ? 'Cortisol & CNS Stress Forecast' : 'مؤشر الكورتيزول والإجهاد العصبي المتوقع'}
                              </h4>
                              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{cort.title}</span>
                            </div>
                          </div>
                          <span style={{ background: cort.bg, color: cort.color, border: `1px solid ${cort.border}`, borderRadius: '8px', padding: '3px 10px', fontSize: '12px', fontWeight: '900' }}>
                            {cort.score}% {cort.level === 'HIGH' ? '🔴 High Tax' : cort.level === 'MODERATE' ? '🟡 Balanced' : '🟢 Low Tax'}
                          </span>
                        </div>

                        {/* Progress / Gauge Bar */}
                        <div style={{ width: '100%', height: '7px', background: 'rgba(255,255,255,0.08)', borderRadius: '10px', overflow: 'hidden', position: 'relative' }}>
                          <div
                            style={{
                              width: `${cort.score}%`,
                              height: '100%',
                              borderRadius: '10px',
                              background: cort.level === 'HIGH'
                                ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                                : cort.level === 'MODERATE'
                                ? 'linear-gradient(90deg, #10b981, #f59e0b)'
                                : '#10b981',
                              transition: 'width 0.4s ease',
                            }}
                          />
                        </div>

                        {/* 3 Scientific Badges */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', fontSize: '11.5px' }}>
                          <div style={{ background: 'var(--bg-card-hover)', border: '1px solid var(--border-color)', padding: '6px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span>🧠</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{lang === 'en' ? 'CNS Load:' : 'إجهاد الجهاز العصبي:'}</span>
                            <strong style={{ color: cort.color }}>{cort.cnsLoad}</strong>
                          </div>
                          <div style={{ background: 'var(--bg-card-hover)', border: '1px solid var(--border-color)', padding: '6px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span>⏳</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{lang === 'en' ? 'Recovery Time:' : 'وقت الاستشفاء:'}</span>
                            <strong style={{ color: 'var(--text-primary)' }}>{cort.recoveryTime}</strong>
                          </div>
                          <div style={{ background: 'var(--bg-card-hover)', border: '1px solid var(--border-color)', padding: '6px 10px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span>💊</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{lang === 'en' ? 'Anti-Catabolic:' : 'مكملات الكبح:'}</span>
                            <strong style={{ color: '#0ea5e9' }}>{cort.supplements}</strong>
                          </div>
                        </div>

                        {/* Recommendation Note */}
                        <div style={{ fontSize: '12px', color: 'var(--text-primary)', background: 'var(--bg-card-hover)', padding: '8px 12px', borderRadius: '8px', borderInlineStart: `3px solid ${cort.color}`, lineHeight: 1.5 }}>
                          💡 <strong style={{ color: 'var(--text-primary)' }}>{lang === 'en' ? 'BeastMode Hormonal Protocol:' : 'بروتوكول التحكم الهرموني:'}</strong> {cort.recommendation}
                        </div>
                      </div>

                      {dw.isRestDay ? (
                        <div style={{ textAlign: 'center', padding: '20px 10px', maxWidth: '500px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
                          <span style={{ fontSize: '36px' }}>🧘‍♂️</span>
                          <h4 style={{ fontWeight: 'bold', margin: 0, color: 'var(--text-primary)' }}>{t.restDayTitle}</h4>
                          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.6', margin: 0 }}>{t.restDayDesc}</p>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                          {/* Day Quick Routine Protocol Toolbar */}
                          <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', padding: '10px 14px', background: 'var(--bg-card-hover)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                                <span>⚡</span>
                                <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{lang === 'en' ? 'Day Protocols:' : 'بروتوكولات اليوم:'}</span>
                              </div>
                              {inlineSavedToast && (
                                <span className="animated-fade" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '6px', padding: '2px 8px', fontSize: '11px', fontWeight: 'bold' }}>
                                  ✓ {lang === 'en' ? 'Auto-Saved' : 'تم الحفظ تلقائياً'}
                                </span>
                              )}
                            </div>

                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                              <button
                                onClick={() => setIsInlineEditing(!isInlineEditing)}
                                className={isInlineEditing ? "glow-btn" : "secondary-btn"}
                                style={{
                                  padding: '5px 12px',
                                  fontSize: '11px',
                                  borderRadius: '8px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  borderColor: isInlineEditing ? 'var(--primary)' : 'var(--border-color)',
                                  background: isInlineEditing ? 'rgba(0, 210, 255, 0.15)' : undefined,
                                  fontWeight: 'bold',
                                }}
                                title={lang === 'en' ? 'Direct Inline Edit Mode' : 'تفعيل التعديل السريع المباشر في نفس الصفحة'}
                              >
                                <Edit3 size={12} />
                                <span>{isInlineEditing ? (lang === 'en' ? 'Done Editing ✓' : 'إنهاء التعديل ✓') : (lang === 'en' ? 'Quick Edit ✏️' : 'تعديل الجدول ✏️')}</span>
                              </button>
                              <button
                                onClick={() => setDynamicWarmupDay(dw)}
                                className="secondary-btn"
                                style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '4px', borderColor: '#f59e0b', color: '#f59e0b' }}
                                title={lang === 'en' ? '3-min Dynamic Mobility Warmup' : 'الإحماء الحركي الذكي لتليين المفاصل (3 دقائق)'}
                              >
                                <span>🤸‍♂️ {lang === 'en' ? '3-Min Warmup' : 'إحماء حركي (3د)'}</span>
                              </button>
                              <button
                                onClick={() => setRoutineCardDay(dw)}
                                className="secondary-btn"
                                style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '4px', borderColor: 'var(--primary)', color: 'var(--primary)' }}
                                title={lang === 'en' ? 'Export Gym Routine Card' : 'تصدير بطاقة التمرين السينمائية للجيم'}
                              >
                                <span>📷 {lang === 'en' ? 'Routine Card' : 'بطاقة التمرين 📷'}</span>
                              </button>
                              <button
                                onClick={() => handleAddWarmupToDay(dw)}
                                className="secondary-btn"
                                style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '4px', borderColor: 'rgba(245, 158, 11, 0.4)', color: '#fbbf24' }}
                                title={lang === 'en' ? 'Add 2 smart warm-up exercises for this day' : 'إضافة تمرينين إحماء مخصصين لليوم'}
                              >
                                <span>🔥 + {lang === 'en' ? 'Add Warm-up' : 'إضافة إحماء'}</span>
                              </button>
                              <button
                                onClick={() => handleAddCooldownToDay(dw)}
                                className="secondary-btn"
                                style={{ padding: '4px 10px', fontSize: '11px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '4px', borderColor: 'rgba(6, 182, 212, 0.4)', color: '#22d3ee' }}
                                title={lang === 'en' ? 'Add 2 recovery/stretching exercises for this day' : 'إضافة تمرينين استشفاء وإطالة لليوم'}
                              >
                                <span>🧊 + {lang === 'en' ? 'Add Recovery' : 'إضافة استشفاء'}</span>
                              </button>
                            </div>
                          </div>

                          {dw.exercises.map((ex: any, exIdx: number) => {
                            if (isInlineEditing) {
                              return (
                                <div
                                  key={ex.id || exIdx}
                                  className="glass-panel animated-fade"
                                  style={{
                                    padding: '16px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '12px',
                                    border: '1px solid var(--primary)',
                                    background: 'rgba(0, 210, 255, 0.03)',
                                    borderRadius: '14px',
                                    marginBottom: '10px',
                                    position: 'relative',
                                  }}
                                >
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                    <div style={{ flex: 1, minWidth: '220px' }}>
                                      <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>
                                        {lang === 'en' ? 'Exercise Name:' : 'اسم التمرين:'}
                                      </label>
                                      <input
                                        type="text"
                                        value={ex.name}
                                        onChange={(e) => handleInlineUpdateExercise(dw.dayIndex, exIdx, 'name', e.target.value)}
                                        className="input-field"
                                        style={{ width: '100%', fontSize: '13px', padding: '8px 12px', borderRadius: '8px', fontWeight: 'bold' }}
                                      />
                                    </div>

                                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '16px' }}>
                                      <button
                                        type="button"
                                        onClick={() => setShowExercisePickerModal({ dayIdx: dw.dayIndex - 1, exIdx })}
                                        className="glow-btn"
                                        style={{ padding: '6px 12px', fontSize: '12px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                        title={lang === 'en' ? 'Swap from Database' : 'استبدال من قاعدة التمارين'}
                                      >
                                        <ArrowLeftRight size={13} />
                                        <span>{lang === 'en' ? 'Swap' : 'استبدال'}</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleInlineDeleteExercise(dw.dayIndex, exIdx)}
                                        className="secondary-btn"
                                        style={{ padding: '6px 10px', fontSize: '12px', borderRadius: '8px', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                                        title={lang === 'en' ? 'Delete Exercise' : 'حذف التمرين'}
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    </div>
                                  </div>

                                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
                                    <div>
                                      <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px', fontWeight: 'bold' }}>
                                        🔄 {lang === 'en' ? 'Sets:' : 'الجولات:'}
                                      </label>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <button
                                          type="button"
                                          onClick={() => handleInlineUpdateExercise(dw.dayIndex, exIdx, 'sets', Math.max(1, (parseInt(String(ex.sets)) || 3) - 1))}
                                          className="secondary-btn"
                                          style={{ width: '32px', height: '32px', padding: 0, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}
                                        >
                                          -
                                        </button>
                                        <span style={{ fontWeight: 'bold', fontSize: '14px', minWidth: '24px', textAlign: 'center', color: 'var(--primary)' }}>
                                          {ex.sets || 3}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => handleInlineUpdateExercise(dw.dayIndex, exIdx, 'sets', (parseInt(String(ex.sets)) || 3) + 1)}
                                          className="secondary-btn"
                                          style={{ width: '32px', height: '32px', padding: 0, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}
                                        >
                                          +
                                        </button>
                                      </div>
                                    </div>

                                    <div>
                                      <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px', fontWeight: 'bold' }}>
                                        🔢 {lang === 'en' ? 'Reps:' : 'التكرار:'}
                                      </label>
                                      <input
                                        type="text"
                                        value={ex.reps || '10-12'}
                                        onChange={(e) => handleInlineUpdateExercise(dw.dayIndex, exIdx, 'reps', e.target.value)}
                                        className="input-field"
                                        style={{ width: '100%', fontSize: '12px', padding: '6px 10px', borderRadius: '8px', textAlign: 'center', fontWeight: 'bold' }}
                                      />
                                    </div>

                                    <div>
                                      <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px', fontWeight: 'bold' }}>
                                        ⚖️ {lang === 'en' ? 'Equipment:' : 'الأداة:'}
                                      </label>
                                      <select
                                        value={ex.weight || 'Dumbbells'}
                                        onChange={(e) => handleInlineUpdateExercise(dw.dayIndex, exIdx, 'weight', e.target.value)}
                                        className="input-field"
                                        style={{ width: '100%', fontSize: '12px', padding: '6px 10px', borderRadius: '8px', background: 'var(--bg-card-hover)', color: 'var(--text-primary)' }}
                                      >
                                        <option value="Dumbbells">دمبلز (Dumbbells)</option>
                                        <option value="Barbell">بار (Barbell)</option>
                                        <option value="Bodyweight">وزن الجسم (Bodyweight)</option>
                                        <option value="Cable">كيبل (Cable)</option>
                                        <option value="Machine">جهاز (Machine)</option>
                                      </select>
                                    </div>
                                  </div>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', paddingTop: '2px' }}>
                                    <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                                      ⚡ {lang === 'en' ? 'Quick Reps:' : 'تكرار سريع:'}
                                    </span>
                                    {[
                                      { label: '8-10', val: '8-10' },
                                      { label: '10-12', val: '10-12' },
                                      { label: '12-15', val: '12-15' },
                                      { label: '4-6', val: '4-6' },
                                      { label: '15-20', val: '15-20' },
                                      { label: '45s', val: '45s' },
                                    ].map((preset, pIdx) => (
                                      <button
                                        key={pIdx}
                                        type="button"
                                        onClick={() => handleInlineUpdateExercise(dw.dayIndex, exIdx, 'reps', preset.val)}
                                        style={{
                                          background: ex.reps === preset.val ? 'rgba(0, 210, 255, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                                          border: ex.reps === preset.val ? '1px solid var(--primary)' : '1px solid rgba(255, 255, 255, 0.08)',
                                          color: ex.reps === preset.val ? 'var(--primary)' : 'var(--text-secondary)',
                                          borderRadius: '10px',
                                          padding: '2px 8px',
                                          fontSize: '10.5px',
                                          cursor: 'pointer',
                                          fontWeight: 'bold',
                                        }}
                                      >
                                        {preset.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              );
                            }

                            return (
                              <div
                                key={ex.id}
                                className="glass-panel animated-fade"
                                style={{
                                  padding: '16px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '12px',
                                  border: '1px solid var(--border-color)',
                                  borderRadius: '12px',
                                  marginBottom: '10px'
                                }}
                              >
                                {/* Line 1: Full Width Name & Tip */}
                                <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-start', width: '100%' }}>
                                  <div style={{ width: '50px', height: '50px', borderRadius: '8px', overflow: 'hidden', background: 'var(--bg-card-hover)', flexShrink: 0, border: '1px solid var(--border-color)' }}>
                                    <ExerciseImage
                                      src={ex.imageUrl}
                                      alt={ex.name}
                                      muscle={ex.targetMuscle}
                                    />
                                  </div>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                      <h4 style={{ fontSize: '14px', fontWeight: '800', margin: 0, color: 'var(--text-primary)' }}>{ex.name}</h4>
                                      {((ex.category || '').toUpperCase() === 'WARMUP' || ex.name.includes('إحماء') || ex.name.includes('Warmup')) && (
                                        <span style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', border: '1px solid rgba(245, 158, 11, 0.4)', borderRadius: '6px', padding: '1px 6px', fontSize: '10px', fontWeight: 'bold' }}>
                                          🔥 {lang === 'en' ? 'Warm-up' : 'إحماء'}
                                        </span>
                                      )}
                                      {((ex.category || '').toUpperCase() === 'COOLDOWN' || ex.name.includes('استشفاء') || ex.name.includes('إطالة') || ex.name.includes('Stretch')) && (
                                        <span style={{ background: 'rgba(6, 182, 212, 0.15)', color: '#22d3ee', border: '1px solid rgba(6, 182, 212, 0.4)', borderRadius: '6px', padding: '1px 6px', fontSize: '10px', fontWeight: 'bold' }}>
                                          🧊 {lang === 'en' ? 'Recovery' : 'استشفاء'}
                                        </span>
                                      )}
                                    </div>
                                    {ex.exerciseTips && (
                                      <p style={{ color: 'var(--text-secondary)', fontSize: '11px', marginTop: '4px', marginBottom: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        💡 {typeof ex.exerciseTips === 'string' ? ex.exerciseTips : (typeof ex.exerciseTips === 'object' && ex.exerciseTips !== null ? JSON.stringify(ex.exerciseTips) : String(ex.exerciseTips || ''))}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Line 2: Stats (Sets, Reps, Rest) & Actions (Swap on Right) */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '12px' }}>
                                  {/* Stats Block */}
                                  <div style={{ display: 'flex', gap: '12px', fontSize: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                                    <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>
                                      🔄 {ex.sets} {t.sets}
                                    </span>
                                    <span style={{ color: 'var(--text-secondary)' }}>
                                      🔢 {ex.reps} {t.reps}
                                    </span>
                                    <span style={{ color: 'var(--text-secondary)' }}>
                                      ⚖️ {ex.weight || 'Bodyweight'}
                                    </span>
                                    <span style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>
                                      ⏱️ {lang === 'en' ? 'Rest' : 'راحة'}: {getRestTime(ex)}
                                    </span>
                                    {ex.targetMuscle && (
                                      <span style={{ color: 'var(--primary)', opacity: 0.8 }}>
                                        🎯 {ex.targetMuscle}
                                      </span>
                                    )}
                                  </div>

                                  {/* Actions Group */}
                                  <div className="no-print" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                    {/* Swap Button is highly visible */}
                                    <button
                                      onClick={() => {
                                        setSelectedDayIndex(dw.dayIndex);
                                        handleFetchAlternatives(ex.id);
                                      }}
                                      className="glow-btn"
                                      style={{
                                        padding: '8px 16px',
                                        fontSize: '13px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        fontWeight: 'bold',
                                        borderRadius: '8px',
                                      }}
                                      title={lang === 'en' ? 'Swap Exercise' : 'استبدال التمرين'}
                                    >
                                      <ArrowLeftRight size={14} />
                                      <span>{lang === 'en' ? 'Swap' : 'استبدال'}</span>
                                    </button>

                                    <button
                                      onClick={() => setViewingExercise(ex)}
                                      className="secondary-btn"
                                      title={lang === 'en' ? 'View Details' : 'عرض تفاصيل وتوجيهات التمرين'}
                                      style={{ padding: '6px 10px', borderRadius: '8px' }}
                                    >
                                      <Info size={13} />
                                    </button>
                                    <button
                                      onClick={() => handleSmartFillActiveEx(ex)}
                                      className="secondary-btn"
                                      title={lang === 'en' ? 'Smart Match from Database' : 'مطابقة ذكية من قاعدة البيانات'}
                                      style={{ padding: '6px 10px', borderRadius: '8px' }}
                                    >
                                      <Sparkles size={13} color="var(--primary)" />
                                    </button>
                                    <button
                                      onClick={() => {
                                        setSelectedDayIndex(dw.dayIndex);
                                        setEditingExercise(ex);
                                      }}
                                      className="secondary-btn"
                                      title={lang === 'en' ? 'Edit Details' : 'تعديل التكرارات والأوزان'}
                                      style={{ padding: '6px 10px', borderRadius: '8px' }}
                                    >
                                      <Edit2 size={13} />
                                    </button>
                                    <button
                                      onClick={() => {
                                        setSelectedDayIndex(dw.dayIndex);
                                        handleDeleteExercise(ex.id);
                                      }}
                                      className="secondary-btn"
                                      title={lang === 'en' ? 'Delete' : 'حذف التمرين'}
                                      style={{ padding: '6px 10px', borderRadius: '8px', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.1)' }}
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}

                          {isInlineEditing && (
                            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                              <button
                                onClick={() => handleOpenLibraryPickerForDay(dw, dw.dayIndex - 1, 'plan')}
                                className="glow-btn"
                                style={{
                                  width: '100%',
                                  padding: '12px',
                                  borderRadius: '12px',
                                  fontSize: '13px',
                                  fontWeight: 'bold',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '8px',
                                }}
                              >
                                <Plus size={16} />
                                <span>{lang === 'en' ? '+ Add Exercises from Library (Multi-Select)' : '+ إضافة تمارين من المكتبة (اختيار متعدد)'}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PRO ATHLETIC QUICK EDIT EXERCISE MODAL */}
      {editingExercise && (
        <EditPlanExerciseModal
          lang={lang}
          editingExercise={editingExercise}
          setEditingExercise={setEditingExercise}
          editSuggestions={editSuggestions}
          setEditSuggestions={setEditSuggestions}
          handleNameChange={handleNameChange}
          handleSelectSuggestion={handleSelectSuggestion}
          getRestTime={getRestTime}
          onSubmit={handleEditExerciseSubmit}
          labels={{ sets: t.sets, reps: t.reps, weight: t.weight, perfTip: t.perfTip, cancel: t.cancel }}
        />
      )}

      {/* SWAP / ALTERNATIVES MODAL */}
      {swapExerciseId && (
        <PlanQuickSwapModal
          lang={lang}
          swapMode={swapMode}
          setSwapMode={setSwapMode}
          aiSwapReason={aiSwapReason}
          setAiSwapReason={setAiSwapReason}
          aiSwapLoading={aiSwapLoading}
          onAISwapSubmit={handleAISwapSubmit}
          swapSearchQuery={swapSearchQuery}
          setSwapSearchQuery={setSwapSearchQuery}
          alternativesLoading={alternativesLoading}
          filteredSwapOptions={getFilteredSwapOptions()}
          onSwapExercise={handleSwapExercise}
          onClose={() => setSwapExerciseId(null)}
          cancelLabel={t.cancel}
        />
      )}

      {/* ADD CUSTOM EXERCISE MODAL */}
      {addingCustom && (
        <AddCustomExerciseModal
          lang={lang}
          customExForm={customExForm}
          setCustomExForm={setCustomExForm}
          customSuggestions={customSuggestions}
          setCustomSuggestions={setCustomSuggestions}
          handleNameChange={handleNameChange}
          handleSelectSuggestion={handleSelectSuggestion}
          onSubmit={handleAddCustomSubmit}
          onClose={() => setAddingCustom(false)}
          labels={{ sets: t.sets, reps: t.reps, weight: t.weight, perfTip: t.perfTip, save: t.save, cancel: t.cancel }}
        />
      )}

      {/* BULK IMPORT MODAL */}
      {showImport && (
        <ImportPlanModal
          lang={lang}
          importPreview={importPreview}
          setImportPreview={setImportPreview}
          importLoading={importLoading}
          fileLoading={fileLoading}
          fillRestDays={fillRestDays}
          onToggleFillRestDays={handleToggleFillRestDays}
          previewDayIndex={previewDayIndex}
          setPreviewDayIndex={setPreviewDayIndex}
          getDayName={getDayName}
          previewSuggestions={previewSuggestions}
          setPreviewSuggestions={setPreviewSuggestions}
          handleNameChange={handleNameChange}
          handleSelectSuggestion={handleSelectSuggestion}
          handleUpdatePreviewEx={handleUpdatePreviewEx}
          handleSmartFillPreviewEx={handleSmartFillPreviewEx}
          onApplyInlineChip={handleApplyInlineChip}
          onRevertOriginalName={handleRevertOriginalName}
          onAutoMatchAll={handleAutoMatchAllPreview}
          onOpenLibraryPickerForPreview={(dayIdx, exIdx) => {
            const targetDay = importPreview?.days?.[dayIdx];
            handleOpenLibraryPickerForDay(targetDay || {}, dayIdx, 'import', exIdx);
          }}
          onConfirmImport={handleConfirmImport}
          onFileUpload={handleFileUpload}
          importListText={importListText}
          setImportListText={setImportListText}
          onImportBulk={handleImportBulk}
          onClose={() => setShowImport(false)}
          labels={{ importBtn: t.importBtn, loading: t.loading, cancel: t.cancel }}
        />
      )}

      {/* PLAN HISTORY MODAL */}
      {showHistory && (
        <PlanHistoryModal
          lang={lang}
          historyLoading={historyLoading}
          historyList={historyList}
          title={t.historyBtn}
          loadingLabel={t.loading}
          weeksLabel={t.weeks}
          cancelLabel={t.cancel}
          onActivatePlan={(id) => handleActivatePlan(Number(id))}
          onClose={() => setShowHistory(false)}
        />
      )}

      {/* MANUAL WORKOUT PLAN BUILDER MODAL */}
      {showManualBuilder && (
        <ManualPlanBuilderModal
          lang={lang}
          manualTitle={manualTitle}
          setManualTitle={setManualTitle}
          manualDays={manualDays}
          setManualDays={setManualDays}
          manualActiveDayIdx={manualActiveDayIdx}
          setManualActiveDayIdx={setManualActiveDayIdx}
          manualSaving={manualSaving}
          setManualSaving={setManualSaving}
          manualEditingPlanId={manualEditingPlanId}
          manualRowSuggestions={manualRowSuggestions}
          setManualRowSuggestions={setManualRowSuggestions}
          showTemplatesModal={showTemplatesModal}
          setShowTemplatesModal={setShowTemplatesModal}
          setShowManualBuilder={setShowManualBuilder}
          setManualSwapTarget={setManualSwapTarget}
          setManualSwapQuery={setManualSwapQuery}
          setShowExercisePickerModal={setShowExercisePickerModal}
          setPickerMuscle={setPickerMuscle}
          setPickerEquipment={setPickerEquipment}
          setPickerQuery={setPickerQuery}
          setActivePlan={setActivePlan}
          setSelectedDayIndex={setSelectedDayIndex}
          fetchHistory={fetchHistory}
          fetchActivePlan={fetchActivePlan}
        />
      )}

      {/* Smart Exercise Alternative Swap Modal */}
      {manualSwapTarget && (
        <PlanExerciseSwapModal
          lang={lang}
          target={manualSwapTarget}
          query={manualSwapQuery}
          setQuery={setManualSwapQuery}
          libraryExercises={libraryExercises}
          onSelectReplacement={(replacement) => {
            const { dayIdx, exIdx } = manualSwapTarget;
            const updated = [...manualDays];
            const prevEx = updated[dayIdx].exercises[exIdx];
            updated[dayIdx].exercises[exIdx] = {
              ...prevEx,
              name: replacement.name,
              targetMuscle: replacement.targetMuscle,
              weight: replacement.weight,
              imageUrl: replacement.imageUrl,
            };
            setManualDays(updated);
            setManualSwapTarget(null);
            setManualSwapQuery('');
          }}
          onClose={() => {
            setManualSwapTarget(null);
            setManualSwapQuery('');
          }}
        />
      )}

      {/* MuscleWiki Exercise Guide Modal */}
      {viewingExercise && (
        <MuscleWikiModal
          exercise={{
            ...viewingExercise,
            name_en: viewingExercise.name,
            name_ar: viewingExercise.name,
            muscle_en: viewingExercise.targetMuscle || 'Chest',
            instructions_ar: viewingExercise.exerciseTips || '',
            image_url: viewingExercise.imageUrl || null,
          }}
          lang={lang}
          onClose={() => setViewingExercise(null)}
        />
      )}

      {/* Preset & Legendary Plans Modal */}
      <PresetPlansModal
        isOpen={showPresetPlansModal}
        lang={lang}
        onClose={() => setShowPresetPlansModal(false)}
        onSelectPlan={handleSelectPresetPlan}
      />

      {/* Multi-Plan Manager Hub Modal */}
      <MultiPlanManagerModal
        isOpen={showMultiPlanModal}
        lang={lang}
        plans={historyList.length > 0 ? historyList : (activePlan ? [activePlan] : [])}
        activePlanId={activePlan?.id || null}
        onClose={() => setShowMultiPlanModal(false)}
        onPlanActivated={(plan) => {
          setActivePlan(plan);
          cacheStore.set('active_plan', plan);
          setSelectedDayIndex(1);
          fetchHistory();
        }}
        onOpenManualBuilderForNew={() => {
          handleOpenManualBuilder(null);
        }}
        onOpenManualBuilderForEdit={(plan) => {
          handleOpenManualBuilder(plan);
        }}
        onOpenPresetsModal={() => {
          setShowPresetPlansModal(true);
        }}
        onRefreshPlans={() => {
          fetchHistory();
          fetchActivePlan();
        }}
      />

      {/* Routine Card Export Modal */}
      {routineCardDay && (
        <RoutineCardExportModal
          isOpen={Boolean(routineCardDay)}
          lang={lang}
          planTitle={activePlan?.title || (lang === 'en' ? 'BeastMode Routine' : 'جدولي التدريبي')}
          dayTitle={routineCardDay.title}
          dayIndex={routineCardDay.dayIndex || 1}
          focusArea={routineCardDay.focusArea}
          exercises={routineCardDay.exercises || []}
          onClose={() => setRoutineCardDay(null)}
        />
      )}

      {/* Dynamic 3-Min Warmup Modal */}
      {dynamicWarmupDay && (
        <DynamicWarmupModal
          isOpen={Boolean(dynamicWarmupDay)}
          lang={lang}
          focusArea={dynamicWarmupDay.focusArea || ''}
          onClose={() => setDynamicWarmupDay(null)}
        />
      )}

      {/* Interactive Visual Exercise Picker Modal (+4,100 Exercises) */}
      {showExercisePickerModal && (
        <ExercisePickerModal
          lang={lang}
          isReplaceMode={showExercisePickerModal.exIdx !== undefined}
          pickerMuscle={pickerMuscle}
          setPickerMuscle={setPickerMuscle}
          pickerEquipment={pickerEquipment}
          setPickerEquipment={setPickerEquipment}
          pickerQuery={pickerQuery}
          setPickerQuery={setPickerQuery}
          libraryExercises={libraryExercises}
          onSelectExercise={(selectedExData) => {
            const { dayIdx, exIdx, target } = showExercisePickerModal;
            if (target === 'import' && importPreview) {
              const updatedDays = importPreview.days.map((d: any, dI: number) => {
                if (dI !== dayIdx) return d;
                const list = [...(d.exercises || [])];
                const mapped = {
                  ...selectedExData,
                  matchedCatalogId: selectedExData.id,
                  matchStatus: 'matched',
                };
                if (exIdx !== undefined && list[exIdx]) {
                  list[exIdx] = { ...list[exIdx], ...mapped };
                } else {
                  list.push(mapped);
                }
                return { ...d, exercises: list };
              });
              setImportPreview({ ...importPreview, days: updatedDays });
            } else if (showManualBuilder) {
              const updated = [...manualDays];
              if (exIdx !== undefined && updated[dayIdx]?.exercises[exIdx]) {
                updated[dayIdx].exercises[exIdx] = {
                  ...updated[dayIdx].exercises[exIdx],
                  ...selectedExData,
                };
              } else {
                if (!updated[dayIdx].exercises) updated[dayIdx].exercises = [];
                updated[dayIdx].exercises.push(selectedExData);
              }
              setManualDays(updated);
            } else if (activePlan) {
              const targetDayIndex = dayIdx + 1;
              if (exIdx !== undefined) {
                handleInlineUpdateExercise(targetDayIndex, exIdx, 'name', selectedExData.name);
                handleInlineUpdateExercise(targetDayIndex, exIdx, 'targetMuscle', selectedExData.targetMuscle);
                handleInlineUpdateExercise(targetDayIndex, exIdx, 'weight', selectedExData.weight);
                handleInlineUpdateExercise(targetDayIndex, exIdx, 'imageUrl', selectedExData.imageUrl);
                handleInlineUpdateExercise(targetDayIndex, exIdx, 'exerciseTips', selectedExData.exerciseTips);
              } else {
                handleInlineAddExercise(targetDayIndex, selectedExData);
              }
            }
            setShowExercisePickerModal(null);
          }}
          onSelectMultipleExercises={(selectedList) => {
            const { dayIdx, target } = showExercisePickerModal;
            if (target === 'import' && importPreview) {
              const updatedDays = importPreview.days.map((d: any, dI: number) => {
                if (dI !== dayIdx) return d;
                const mappedBatch = selectedList.map((ex) => ({
                  ...ex,
                  matchedCatalogId: ex.id,
                  matchStatus: 'matched',
                }));
                return { ...d, exercises: [...(d.exercises || []), ...mappedBatch] };
              });
              setImportPreview({ ...importPreview, days: updatedDays });
            } else if (showManualBuilder) {
              const updated = [...manualDays];
              if (!updated[dayIdx].exercises) updated[dayIdx].exercises = [];
              updated[dayIdx].exercises.push(...selectedList);
              setManualDays(updated);
            } else if (activePlan) {
              const targetDayIndex = dayIdx + 1;
              handleInlineAddMultipleExercises(targetDayIndex, selectedList);
            }
            toast.success(
              lang === 'en'
                ? `Added ${selectedList.length} exercises from library! ⚡`
                : `تمت إضافة ${selectedList.length} تمارين من المكتبة دفعة واحدة! ⚡`
            );
            setShowExercisePickerModal(null);
          }}
          onClose={() => setShowExercisePickerModal(null)}
        />
      )}
    </div>
  );
};

