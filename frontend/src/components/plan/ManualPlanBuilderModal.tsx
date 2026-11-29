import React from 'react';
import { Trash2, Plus, Sparkles, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Dumbbell, Copy, Timer, Calendar, Search } from 'lucide-react';
import { toast } from '../../utils/toast';
import { confirmAction } from '../../utils/confirmDialog';
import { api } from '../../services/api';
import { cacheStore } from '../../utils/cacheStore';
import {
  getDayName as getDayNameForLang,
  getSmartCooldownRoutine as getSmartCooldownRoutineForLang,
  getSmartWarmupRoutine as getSmartWarmupRoutineForLang,
  normalizeEquipment,
  normalizeRestSeconds,
  normalizeTargetMuscle,
  normalizeTimedReps,
} from '../../utils/planRoutines';

export interface ManualPlanBuilderModalProps {
  lang: 'ar' | 'en';
  manualTitle: string;
  setManualTitle: React.Dispatch<React.SetStateAction<string>>;
  manualDays: any[];
  setManualDays: React.Dispatch<React.SetStateAction<any[]>>;
  manualActiveDayIdx: number;
  setManualActiveDayIdx: React.Dispatch<React.SetStateAction<number>>;
  manualSaving: boolean;
  setManualSaving: React.Dispatch<React.SetStateAction<boolean>>;
  manualEditingPlanId: number | null;
  manualRowSuggestions: { dayIdx: number; exIdx: number; list: any[] } | null;
  setManualRowSuggestions: React.Dispatch<React.SetStateAction<{ dayIdx: number; exIdx: number; list: any[] } | null>>;
  showTemplatesModal: boolean;
  setShowTemplatesModal: React.Dispatch<React.SetStateAction<boolean>>;
  setShowManualBuilder: React.Dispatch<React.SetStateAction<boolean>>;
  setManualSwapTarget: React.Dispatch<React.SetStateAction<any>>;
  setManualSwapQuery: React.Dispatch<React.SetStateAction<string>>;
  setShowExercisePickerModal: React.Dispatch<React.SetStateAction<{ dayIdx: number; exIdx?: number; target?: 'plan' | 'builder' | 'import' } | null>>;
  setPickerMuscle: React.Dispatch<React.SetStateAction<string>>;
  setPickerEquipment: React.Dispatch<React.SetStateAction<string>>;
  setPickerQuery: React.Dispatch<React.SetStateAction<string>>;
  setActivePlan: React.Dispatch<React.SetStateAction<any>>;
  setSelectedDayIndex: React.Dispatch<React.SetStateAction<number>>;
  fetchHistory: () => Promise<void> | void;
  fetchActivePlan: () => Promise<void> | void;
}

export const ManualPlanBuilderModal: React.FC<ManualPlanBuilderModalProps> = ({
  lang,
  manualTitle,
  setManualTitle,
  manualDays,
  setManualDays,
  manualActiveDayIdx,
  setManualActiveDayIdx,
  manualSaving,
  setManualSaving,
  manualEditingPlanId,
  manualRowSuggestions,
  setManualRowSuggestions,
  showTemplatesModal,
  setShowTemplatesModal,
  setShowManualBuilder,
  setManualSwapTarget,
  setManualSwapQuery,
  setShowExercisePickerModal,
  setPickerMuscle,
  setPickerEquipment,
  setPickerQuery,
  setActivePlan,
  setSelectedDayIndex,
  fetchHistory,
  fetchActivePlan,
}) => {
  const getDayName = (index: number) => getDayNameForLang(index, lang);
  const getSmartWarmupRoutine = (focus = '', title = '') => getSmartWarmupRoutineForLang(focus, title, lang);
  const getSmartCooldownRoutine = (focus = '', title = '') => getSmartCooldownRoutineForLang(focus, title, lang);

  return (

        <div
          className="modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.90)',
            backdropFilter: 'blur(12px)',
            zIndex: 1150,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            overflowY: 'auto',
          }}
          onClick={() => {
            setShowManualBuilder(false);
            setManualRowSuggestions(null);
          }}
        >
          <div
            className="glass-card plan-architect-modal"
            style={{
              width: '100%',
              maxWidth: '1020px',
              maxHeight: '94vh',
              overflowY: 'auto',
              overflowX: 'hidden',
              borderRadius: '24px',
              padding: '22px 20px',
              border: '1px solid var(--border-color)',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
              boxShadow: 'var(--glass-shadow)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(0, 210, 255, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                    <Dumbbell size={20} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '20px', fontWeight: '900', margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.3px' }}>
                      {lang === 'en' ? 'Custom Workout Plan Architect' : 'منشئ ومصمم الجدول التدريبي المتقدم ✍️'}
                    </h2>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
                      {lang === 'en' ? 'Design days 1–7 freely, search 4,100+ exercises with instant autocomplete.' : 'صمم أيامك التدريبية بحرية، مع بحث فوري واقتراحات تلقائية من أكثر من 4,100 تمرين.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Header Actions: Starter Templates & Close */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowTemplatesModal(!showTemplatesModal)}
                  className="glow-btn"
                  style={{ padding: '8px 14px', fontSize: '12px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Sparkles size={14} />
                  <span>{lang === 'en' ? 'Load Ready Template 📋' : 'تطبيق قالب جاهز 📋'}</span>
                </button>
                <button
                  onClick={() => setShowManualBuilder(false)}
                  className="secondary-btn"
                  style={{ width: '36px', height: '36px', borderRadius: '50%', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Template Selector Drawer */}
            {showTemplatesModal && (
              <div style={{ background: 'rgba(0, 210, 255, 0.05)', border: '1px solid rgba(0, 210, 255, 0.25)', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ margin: 0, fontSize: '13px', color: 'var(--primary)', fontWeight: 'bold' }}>
                    ⚡ {lang === 'en' ? 'Choose a Pro Workout Split Template to Auto-Fill:' : 'اختر قالباً تدريبياً معتمداً للتعبئة الفورية بنقرة واحدة:'}
                  </h4>
                  <button onClick={() => setShowTemplatesModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '12px' }}>✕</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
                  {[
                    { key: 'ppl', titleEn: 'Push Pull Legs (6 Days)', titleAr: 'Push Pull Legs (6 أيام)', desc: 'صدر/ترايسبس - ظهر/بايسبس - أرجل' },
                    { key: 'upper_lower', titleEn: 'Upper / Lower (4 Days)', titleAr: 'علوي / سفلي (4 أيام)', desc: 'يومان علوي + يومان سفلي + 3 راحة' },
                    { key: 'full_body', titleEn: 'Full Body 3x (3 Days)', titleAr: 'كامل الجسم (3 أيام)', desc: '3 أيام شاملة مع يوم راحة بين كل يوم' },
                    { key: 'arnold', titleEn: 'Arnold Split (6 Days)', titleAr: 'جدول أرنولد (6 أيام)', desc: 'صدر وظهر - أكتاف وذراعين - أرجل' },
                    { key: 'bro_split', titleEn: 'Bro Split (5 Days)', titleAr: 'عضلة كل يوم (5 أيام)', desc: 'صدر - ظهر - أرجل - أكتاف - ذراعين' },
                  ].map((tpl) => (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() => {
                        if (tpl.key === 'ppl') {
                          setManualTitle(lang === 'en' ? 'PPL Hypertrophy 6-Day Split' : 'جدول بوش بول ليجز (PPL 6 أيام)');
                          setManualDays([
                            { dayIndex: 1, title: 'Push Day A (Chest & Triceps)', focusArea: 'صدر، ترايسبس، كتف أمامي', isRestDay: false, exercises: [
                              { name: 'Barbell Bench Press', targetMuscle: 'Chest', sets: 4, reps: '8-10', weight: 'Barbell' },
                              { name: 'Incline Dumbbell Press', targetMuscle: 'Chest', sets: 3, reps: '10-12', weight: 'Dumbbells' },
                              { name: 'Dumbbell Lateral Raise', targetMuscle: 'Shoulders', sets: 4, reps: '12-15', weight: 'Dumbbells' },
                              { name: 'Cable Tricep Pushdown', targetMuscle: 'Triceps', sets: 3, reps: '12-15', weight: 'Cable' },
                            ] },
                            { dayIndex: 2, title: 'Pull Day A (Back & Biceps)', focusArea: 'ظهر، بايسبس، كتف خلفي', isRestDay: false, exercises: [
                              { name: 'Lat Pulldown', targetMuscle: 'Back', sets: 4, reps: '10-12', weight: 'Cable' },
                              { name: 'Seated Cable Row', targetMuscle: 'Back', sets: 3, reps: '10-12', weight: 'Cable' },
                              { name: 'Face Pulls', targetMuscle: 'Shoulders', sets: 3, reps: '15', weight: 'Cable' },
                              { name: 'Barbell Bicep Curl', targetMuscle: 'Biceps', sets: 3, reps: '10-12', weight: 'Barbell' },
                            ] },
                            { dayIndex: 3, title: 'Legs Day A (Quads & Abs)', focusArea: 'أرجل أمامية، بطن', isRestDay: false, exercises: [
                              { name: 'Barbell Squat', targetMuscle: 'Quadriceps', sets: 4, reps: '8-10', weight: 'Barbell' },
                              { name: 'Leg Press', targetMuscle: 'Quadriceps', sets: 3, reps: '10-12', weight: 'Machine' },
                              { name: 'Standing Calf Raise', targetMuscle: 'Calves', sets: 4, reps: '15', weight: 'Machine' },
                              { name: 'Hanging Leg Raise', targetMuscle: 'Abs', sets: 3, reps: '15', weight: 'Bodyweight' },
                            ] },
                            { dayIndex: 4, title: 'Push Day B (Shoulders & Chest)', focusArea: 'أكتاف، صدر، ترايسبس', isRestDay: false, exercises: [
                              { name: 'Overhead Shoulder Press', targetMuscle: 'Shoulders', sets: 4, reps: '8-10', weight: 'Dumbbells' },
                              { name: 'Dumbbell Chest Fly', targetMuscle: 'Chest', sets: 3, reps: '12-15', weight: 'Dumbbells' },
                              { name: 'Dips', targetMuscle: 'Triceps', sets: 3, reps: '10-12', weight: 'Bodyweight' },
                            ] },
                            { dayIndex: 5, title: 'Pull Day B (Upper Back & Rear Delts)', focusArea: 'ظهر، بايسبس', isRestDay: false, exercises: [
                              { name: 'Bent Over Barbell Row', targetMuscle: 'Back', sets: 4, reps: '8-10', weight: 'Barbell' },
                              { name: 'Hammer Curls', targetMuscle: 'Biceps', sets: 3, reps: '12', weight: 'Dumbbells' },
                              { name: 'Hyperextensions', targetMuscle: 'Back', sets: 3, reps: '15', weight: 'Bodyweight' },
                            ] },
                            { dayIndex: 6, title: 'Legs Day B (Hamstrings & Glutes)', focusArea: 'أرجل خلفية، سمانة', isRestDay: false, exercises: [
                              { name: 'Romanian Deadlift', targetMuscle: 'Hamstrings', sets: 4, reps: '8-10', weight: 'Barbell' },
                              { name: 'Leg Curl', targetMuscle: 'Hamstrings', sets: 3, reps: '12', weight: 'Machine' },
                              { name: 'Plank', targetMuscle: 'Abs', sets: 3, reps: '60s', weight: 'Bodyweight' },
                            ] },
                            { dayIndex: 7, title: 'Rest & Active Recovery', focusArea: 'استشفاء كامل', isRestDay: true, exercises: [] },
                          ]);
                        } else if (tpl.key === 'upper_lower') {
                          setManualTitle(lang === 'en' ? 'Upper / Lower 4-Day Split' : 'جدول علوي / سفلي (4 أيام)');
                          setManualDays([
                            { dayIndex: 1, title: 'Upper Body Power', focusArea: 'صدر، ظهر، أكتاف، ذراعين', isRestDay: false, exercises: [
                              { name: 'Barbell Bench Press', targetMuscle: 'Chest', sets: 4, reps: '6-8', weight: 'Barbell' },
                              { name: 'Lat Pulldown', targetMuscle: 'Back', sets: 4, reps: '8-10', weight: 'Cable' },
                              { name: 'Overhead Shoulder Press', targetMuscle: 'Shoulders', sets: 3, reps: '8-10', weight: 'Dumbbells' },
                              { name: 'Barbell Bicep Curl', targetMuscle: 'Biceps', sets: 3, reps: '10-12', weight: 'Barbell' },
                            ] },
                            { dayIndex: 2, title: 'Lower Body Strength', focusArea: 'أرجل، سمانة، بطن', isRestDay: false, exercises: [
                              { name: 'Barbell Squat', targetMuscle: 'Quadriceps', sets: 4, reps: '6-8', weight: 'Barbell' },
                              { name: 'Romanian Deadlift', targetMuscle: 'Hamstrings', sets: 3, reps: '8-10', weight: 'Barbell' },
                              { name: 'Standing Calf Raise', targetMuscle: 'Calves', sets: 4, reps: '15', weight: 'Machine' },
                              { name: 'Hanging Leg Raise', targetMuscle: 'Abs', sets: 3, reps: '15', weight: 'Bodyweight' },
                            ] },
                            { dayIndex: 3, title: 'Rest & Recovery', focusArea: 'استشفاء', isRestDay: true, exercises: [] },
                            { dayIndex: 4, title: 'Upper Body Hypertrophy', focusArea: 'صدر، ظهر، أكتاف، ذراعين', isRestDay: false, exercises: [
                              { name: 'Incline Dumbbell Press', targetMuscle: 'Chest', sets: 4, reps: '10-12', weight: 'Dumbbells' },
                              { name: 'Seated Cable Row', targetMuscle: 'Back', sets: 4, reps: '10-12', weight: 'Cable' },
                              { name: 'Dumbbell Lateral Raise', targetMuscle: 'Shoulders', sets: 4, reps: '12-15', weight: 'Dumbbells' },
                              { name: 'Cable Tricep Pushdown', targetMuscle: 'Triceps', sets: 3, reps: '12-15', weight: 'Cable' },
                            ] },
                            { dayIndex: 5, title: 'Lower Body Hypertrophy', focusArea: 'أرجل، سمانة، بطن', isRestDay: false, exercises: [
                              { name: 'Leg Press', targetMuscle: 'Quadriceps', sets: 4, reps: '10-12', weight: 'Machine' },
                              { name: 'Leg Extension', targetMuscle: 'Quadriceps', sets: 3, reps: '12-15', weight: 'Machine' },
                              { name: 'Leg Curl', targetMuscle: 'Hamstrings', sets: 3, reps: '12-15', weight: 'Machine' },
                              { name: 'Plank', targetMuscle: 'Abs', sets: 3, reps: '60s', weight: 'Bodyweight' },
                            ] },
                            { dayIndex: 6, title: 'Rest Day', focusArea: 'استشفاء', isRestDay: true, exercises: [] },
                            { dayIndex: 7, title: 'Rest Day', focusArea: 'استشفاء', isRestDay: true, exercises: [] },
                          ]);
                        } else if (tpl.key === 'full_body') {
                          setManualTitle(lang === 'en' ? 'Full Body 3-Day Foundation' : 'جدول كامل الجسم (3 أيام)');
                          setManualDays([
                            { dayIndex: 1, title: 'Full Body Workout A', focusArea: 'كامل الجسم', isRestDay: false, exercises: [
                              { name: 'Barbell Squat', targetMuscle: 'Quadriceps', sets: 3, reps: '8-10', weight: 'Barbell' },
                              { name: 'Barbell Bench Press', targetMuscle: 'Chest', sets: 3, reps: '8-10', weight: 'Barbell' },
                              { name: 'Lat Pulldown', targetMuscle: 'Back', sets: 3, reps: '10-12', weight: 'Cable' },
                              { name: 'Overhead Shoulder Press', targetMuscle: 'Shoulders', sets: 3, reps: '10-12', weight: 'Dumbbells' },
                            ] },
                            { dayIndex: 2, title: 'Rest & Recovery', focusArea: 'استشفاء', isRestDay: true, exercises: [] },
                            { dayIndex: 3, title: 'Full Body Workout B', focusArea: 'كامل الجسم', isRestDay: false, exercises: [
                              { name: 'Romanian Deadlift', targetMuscle: 'Hamstrings', sets: 3, reps: '8-10', weight: 'Barbell' },
                              { name: 'Incline Dumbbell Press', targetMuscle: 'Chest', sets: 3, reps: '10-12', weight: 'Dumbbells' },
                              { name: 'Seated Cable Row', targetMuscle: 'Back', sets: 3, reps: '10-12', weight: 'Cable' },
                              { name: 'Dumbbell Lateral Raise', targetMuscle: 'Shoulders', sets: 3, reps: '12-15', weight: 'Dumbbells' },
                            ] },
                            { dayIndex: 4, title: 'Rest & Recovery', focusArea: 'استشفاء', isRestDay: true, exercises: [] },
                            { dayIndex: 5, title: 'Full Body Workout C', focusArea: 'كامل الجسم', isRestDay: false, exercises: [
                              { name: 'Leg Press', targetMuscle: 'Quadriceps', sets: 3, reps: '10-12', weight: 'Machine' },
                              { name: 'Dips', targetMuscle: 'Chest', sets: 3, reps: '10-12', weight: 'Bodyweight' },
                              { name: 'Barbell Bicep Curl', targetMuscle: 'Biceps', sets: 3, reps: '12', weight: 'Barbell' },
                              { name: 'Plank', targetMuscle: 'Abs', sets: 3, reps: '60s', weight: 'Bodyweight' },
                            ] },
                            { dayIndex: 6, title: 'Rest Day', focusArea: 'استشفاء', isRestDay: true, exercises: [] },
                            { dayIndex: 7, title: 'Rest Day', focusArea: 'استشفاء', isRestDay: true, exercises: [] },
                          ]);
                        } else {
                          // Arnold / Bro Split
                          setManualTitle(lang === 'en' ? 'Arnold Classic Split (6 Days)' : 'جدول أرنولد الكلاسيكي (6 أيام)');
                          setManualDays([
                            { dayIndex: 1, title: 'Chest & Back (Antagonist)', focusArea: 'صدر، ظهر', isRestDay: false, exercises: [
                              { name: 'Barbell Bench Press', targetMuscle: 'Chest', sets: 4, reps: '8-10', weight: 'Barbell' },
                              { name: 'Incline Dumbbell Press', targetMuscle: 'Chest', sets: 3, reps: '10-12', weight: 'Dumbbells' },
                              { name: 'Lat Pulldown', targetMuscle: 'Back', sets: 4, reps: '10-12', weight: 'Cable' },
                              { name: 'Seated Cable Row', targetMuscle: 'Back', sets: 3, reps: '10-12', weight: 'Cable' },
                            ] },
                            { dayIndex: 2, title: 'Shoulders & Arms', focusArea: 'أكتاف، بايسبس، ترايسبس', isRestDay: false, exercises: [
                              { name: 'Overhead Shoulder Press', targetMuscle: 'Shoulders', sets: 4, reps: '8-10', weight: 'Dumbbells' },
                              { name: 'Dumbbell Lateral Raise', targetMuscle: 'Shoulders', sets: 4, reps: '12-15', weight: 'Dumbbells' },
                              { name: 'Barbell Bicep Curl', targetMuscle: 'Biceps', sets: 3, reps: '10-12', weight: 'Barbell' },
                              { name: 'Cable Tricep Pushdown', targetMuscle: 'Triceps', sets: 3, reps: '12-15', weight: 'Cable' },
                            ] },
                            { dayIndex: 3, title: 'Legs & Calves', focusArea: 'أرجل، سمانة، بطن', isRestDay: false, exercises: [
                              { name: 'Barbell Squat', targetMuscle: 'Quadriceps', sets: 4, reps: '8-10', weight: 'Barbell' },
                              { name: 'Romanian Deadlift', targetMuscle: 'Hamstrings', sets: 3, reps: '10-12', weight: 'Barbell' },
                              { name: 'Leg Press', targetMuscle: 'Quadriceps', sets: 3, reps: '10-12', weight: 'Machine' },
                              { name: 'Hanging Leg Raise', targetMuscle: 'Abs', sets: 3, reps: '15', weight: 'Bodyweight' },
                            ] },
                            { dayIndex: 4, title: 'Chest & Back B', focusArea: 'صدر، ظهر', isRestDay: false, exercises: [
                              { name: 'Dumbbell Bench Press', targetMuscle: 'Chest', sets: 4, reps: '10-12', weight: 'Dumbbells' },
                              { name: 'Bent Over Barbell Row', targetMuscle: 'Back', sets: 4, reps: '8-10', weight: 'Barbell' },
                            ] },
                            { dayIndex: 5, title: 'Shoulders & Arms B', focusArea: 'أكتاف، ذراعين', isRestDay: false, exercises: [
                              { name: 'Arnold Press', targetMuscle: 'Shoulders', sets: 4, reps: '10-12', weight: 'Dumbbells' },
                              { name: 'Hammer Curls', targetMuscle: 'Biceps', sets: 3, reps: '12', weight: 'Dumbbells' },
                            ] },
                            { dayIndex: 6, title: 'Legs B', focusArea: 'أرجل، بطن', isRestDay: false, exercises: [
                              { name: 'Leg Extension', targetMuscle: 'Quadriceps', sets: 4, reps: '12-15', weight: 'Machine' },
                              { name: 'Leg Curl', targetMuscle: 'Hamstrings', sets: 4, reps: '12-15', weight: 'Machine' },
                            ] },
                            { dayIndex: 7, title: 'Rest & Recovery', focusArea: 'استشفاء', isRestDay: true, exercises: [] },
                          ]);
                        }
                        setShowTemplatesModal(false);
                      }}
                      className="secondary-btn"
                      style={{
                        padding: '12px 14px',
                        borderRadius: '12px',
                        textAlign: lang === 'en' ? 'left' : 'right',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ fontWeight: '800', color: 'var(--text-primary)', fontSize: '13px' }}>{lang === 'en' ? tpl.titleEn : tpl.titleAr}</span>
                      <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>{tpl.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Plan Title Input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                {lang === 'en' ? 'Workout Routine Name:' : 'اسم ومسمى الجدول التدريبي:'}
              </label>
              <input
                type="text"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder={lang === 'en' ? 'E.g., Hypertrophy Push Pull Legs' : 'مثال: جدول التضخيم 5 أيام (Push Pull Legs)'}
                className="input-field"
                style={{ padding: '12px 14px', borderRadius: '12px', fontSize: '14px' }}
              />
            </div>

            {/* Day Selector & Navigation Section */}
            <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Calendar size={18} color="var(--primary)" />
                  <span style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)' }}>
                    {lang === 'en' ? 'Select Day to Edit Exercises:' : '📅 اختر اليوم التدريبي لتعديل تمارينه:'}
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    ({manualDays.length} {lang === 'en' ? 'days in routine' : 'أيام في البرنامج'})
                  </span>
                </div>

                {/* Add Day Button */}
                {manualDays.length < 7 && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextDayNum = manualDays.length + 1;
                      const newDay = {
                        dayIndex: nextDayNum,
                        title: `اليوم ${nextDayNum} (${getDayName(nextDayNum)})`,
                        focusArea: 'صدر، ظهر',
                        isRestDay: false,
                        exercises: [
                          { name: 'Pushups', targetMuscle: 'Chest', sets: 3, reps: '10-12', weight: 'Bodyweight' }
                        ]
                      };
                      setManualDays([...manualDays, newDay]);
                      setManualActiveDayIdx(nextDayNum);
                    }}
                    className="glow-btn"
                    style={{ padding: '6px 14px', fontSize: '12px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <span>+ {lang === 'en' ? 'Add Another Day' : 'إضافة يوم جديد'}</span>
                  </button>
                )}
              </div>

              {/* Day Selector Tabs (Days 1 to N) */}
              <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '6px', scrollbarWidth: 'thin' }}>
                {manualDays.map((day, idx) => {
                  const dayNum = day.dayIndex !== undefined ? day.dayIndex : idx + 1;
                  const isActive = dayNum === manualActiveDayIdx || (manualActiveDayIdx === undefined && idx === 0);
                  const count = day.exercises ? day.exercises.length : 0;
                  const dayName = getDayName(dayNum);
                  const cleanFocus = day.isRestDay
                    ? (lang === 'en' ? 'Rest' : 'راحة')
                    : (day.focusArea
                        ? (day.focusArea.split('،')[0]?.split(',')[0]?.split('&')[0]?.trim() || (lang === 'en' ? 'Workout' : 'تمرين'))
                        : (lang === 'en' ? 'Workout' : 'تمرين'));

                  return (
                    <button
                      key={dayNum}
                      type="button"
                      onClick={() => {
                        setManualActiveDayIdx(dayNum);
                        setManualRowSuggestions(null);
                      }}
                      style={{
                        padding: '10px 14px',
                        borderRadius: '12px',
                        fontSize: '13px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        border: isActive ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                        background: isActive ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : 'var(--bg-card-hover)',
                        color: isActive ? 'var(--primary-contrast, #050710)' : (day.isRestDay ? 'var(--text-muted)' : 'var(--text-primary)'),
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '4px',
                        minWidth: '130px',
                        maxWidth: '170px',
                        flex: '0 0 auto',
                        overflow: 'hidden',
                        transition: 'all 0.2s ease',
                        boxShadow: isActive ? '0 4px 16px var(--primary-glow)' : 'none',
                        transform: isActive ? 'scale(1.02)' : 'scale(1)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', width: '100%' }}>
                        <span style={{ fontWeight: '900' }}>{lang === 'en' ? `Day ${dayNum}` : `اليوم ${dayNum}`}</span>
                        {day.isRestDay ? (
                          <span style={{ fontSize: '12px' }}>💤</span>
                        ) : (
                          <span style={{
                            background: isActive ? 'rgba(0,0,0,0.25)' : 'var(--border-color)',
                            color: isActive ? '#fff' : 'var(--primary)',
                            padding: '1px 6px',
                            borderRadius: '8px',
                            fontSize: '10.5px',
                            fontWeight: '800',
                            whiteSpace: 'nowrap',
                          }}>
                            {count} {lang === 'en' ? 'ex' : 'تمارين'}
                          </span>
                        )}
                      </div>
                      <span style={{
                        fontSize: '11px',
                        opacity: isActive ? 0.95 : 0.7,
                        width: '100%',
                        maxWidth: '145px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        display: 'block',
                        textAlign: 'center',
                      }}>
                        {dayName} • {cleanFocus}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Day Card Editor */}
            {(() => {
              const safeIndex = Math.max(0, manualDays.findIndex(d => (d.dayIndex || 1) === manualActiveDayIdx));
              const dayIdx = safeIndex !== -1 && safeIndex < manualDays.length ? safeIndex : 0;
              const currentDay = manualDays[dayIdx] || manualDays[0];

              const updateCurrentDay = (fieldOrObj: string | Record<string, any>, val?: any) => {
                setManualDays((prevDays) => {
                  const updated = [...prevDays];
                  const safeIdx = Math.max(0, updated.findIndex(d => (d.dayIndex || 1) === manualActiveDayIdx));
                  const targetIdx = safeIdx < updated.length ? safeIdx : 0;
                  if (typeof fieldOrObj === 'object') {
                    updated[targetIdx] = { ...updated[targetIdx], ...fieldOrObj };
                  } else {
                    updated[targetIdx] = { ...updated[targetIdx], [fieldOrObj]: val };
                  }
                  return updated;
                });
              };

              const addExercise = () => {
                setManualDays((prevDays) => {
                  const updated = [...prevDays];
                  const safeIdx = Math.max(0, updated.findIndex(d => (d.dayIndex || 1) === manualActiveDayIdx));
                  const targetIdx = safeIdx < updated.length ? safeIdx : 0;
                  const currentExs = updated[targetIdx].exercises || [];
                  updated[targetIdx] = {
                    ...updated[targetIdx],
                    isRestDay: false,
                    exercises: [
                      ...currentExs,
                      {
                        id: `ex_${targetIdx + 1}_${Date.now()}`,
                        name: '',
                        targetMuscle: 'Chest',
                        sets: 3,
                        reps: '10-12',
                        weight: 'Dumbbells',
                        category: 'MAIN',
                        restSeconds: 60,
                      },
                    ],
                  };
                  return updated;
                });
              };

              const duplicateExercise = (exIdx: number) => {
                setManualDays((prevDays) => {
                  const updated = [...prevDays];
                  const safeIdx = Math.max(0, updated.findIndex(d => (d.dayIndex || 1) === manualActiveDayIdx));
                  const targetIdx = safeIdx < updated.length ? safeIdx : 0;
                  const exs = [...(updated[targetIdx].exercises || [])];
                  const item = JSON.parse(JSON.stringify(exs[exIdx]));
                  item.id = `ex_${targetIdx + 1}_${Date.now()}`;
                  exs.splice(exIdx + 1, 0, item);
                  updated[targetIdx] = { ...updated[targetIdx], exercises: exs };
                  return updated;
                });
              };

              const removeExercise = (exIdx: number) => {
                setManualDays((prevDays) => {
                  const updated = [...prevDays];
                  const safeIdx = Math.max(0, updated.findIndex(d => (d.dayIndex || 1) === manualActiveDayIdx));
                  const targetIdx = safeIdx < updated.length ? safeIdx : 0;
                  const exs = [...(updated[targetIdx].exercises || [])];
                  exs.splice(exIdx, 1);
                  updated[targetIdx] = { ...updated[targetIdx], exercises: exs };
                  return updated;
                });
                setManualRowSuggestions(null);
              };

              const moveExerciseUp = (exIdx: number) => {
                if (exIdx === 0) return;
                setManualDays((prevDays) => {
                  const updated = [...prevDays];
                  const safeIdx = Math.max(0, updated.findIndex(d => (d.dayIndex || 1) === manualActiveDayIdx));
                  const targetIdx = safeIdx < updated.length ? safeIdx : 0;
                  const exs = [...(updated[targetIdx].exercises || [])];
                  const item = exs.splice(exIdx, 1)[0];
                  exs.splice(exIdx - 1, 0, item);
                  updated[targetIdx] = { ...updated[targetIdx], exercises: exs };
                  return updated;
                });
                setManualRowSuggestions(null);
              };

              const moveExerciseDown = (exIdx: number) => {
                setManualDays((prevDays) => {
                  const updated = [...prevDays];
                  const safeIdx = Math.max(0, updated.findIndex(d => (d.dayIndex || 1) === manualActiveDayIdx));
                  const targetIdx = safeIdx < updated.length ? safeIdx : 0;
                  const exs = [...(updated[targetIdx].exercises || [])];
                  if (exIdx >= exs.length - 1) return prevDays;
                  const item = exs.splice(exIdx, 1)[0];
                  exs.splice(exIdx + 1, 0, item);
                  updated[targetIdx] = { ...updated[targetIdx], exercises: exs };
                  return updated;
                });
                setManualRowSuggestions(null);
              };

              const updateExercise = (exIdx: number, field: string, val: any) => {
                setManualDays((prevDays) => {
                  const updated = [...prevDays];
                  const safeIdx = Math.max(0, updated.findIndex(d => (d.dayIndex || 1) === manualActiveDayIdx));
                  const targetIdx = safeIdx < updated.length ? safeIdx : 0;
                  const exs = [...(updated[targetIdx].exercises || [])];
                  const currentEx = exs[exIdx] || {};
                  const nextEx = { ...currentEx, [field]: val };
                  if (field === 'reps') {
                    const s = String(val).toLowerCase();
                    if (s.includes('s') || s.includes('min') || s.includes('ثانية') || s.includes('دقيق')) {
                      nextEx.isTimed = true;
                    }
                  }
                  exs[exIdx] = nextEx;
                  updated[targetIdx] = { ...updated[targetIdx], exercises: exs };
                  return updated;
                });
              };

              const handleRowNameSearch = (val: string, exIdx: number) => {
                updateExercise(exIdx, 'name', val);
                const trimmed = val.trim();
                if (trimmed.length >= 1) {
                  api.searchExercises(trimmed, 8).then((matches) => {
                    setManualRowSuggestions({ dayIdx, exIdx, list: matches });
                  });
                } else {
                  setManualRowSuggestions(null);
                }
              };

              const selectRowSuggestion = (sug: any, exIdx: number) => {
                const cleanName = lang === 'ar' ? (sug.name_ar || sug.name_en) : (sug.name_en || sug.name_ar);
                const muscle = sug.muscle_ar || sug.muscle_en || 'الصدر';
                const equipment = sug.equipment_ar || sug.equipment_en || 'دمبلز';
                const tips = sug.instructions_ar || sug.instructions_en || '';
                const img = sug.image_url || sug.gif_url || '';

                setManualDays((prevDays) => {
                  const updated = [...prevDays];
                  const safeIdx = Math.max(0, updated.findIndex(d => (d.dayIndex || 1) === manualActiveDayIdx));
                  const targetIdx = safeIdx < updated.length ? safeIdx : 0;
                  const exs = [...(updated[targetIdx].exercises || [])];
                  exs[exIdx] = {
                    ...exs[exIdx],
                    name: cleanName,
                    targetMuscle: muscle,
                    weight: equipment,
                    exerciseTips: tips,
                    imageUrl: img,
                    sets: exs[exIdx]?.sets || 3,
                    reps: exs[exIdx]?.reps || '10-12',
                  } as any;
                  updated[targetIdx] = { ...updated[targetIdx], exercises: exs };
                  return updated;
                });
                setManualRowSuggestions(null);
              };

              const clearDayExercises = async () => {
                if (await confirmAction(lang === 'en' ? 'Clear all exercises for this day?' : 'هل تود مسح جميع تمارين هذا اليوم؟')) {
                  const updated = [...manualDays];
                  updated[dayIdx].exercises = [];
                  setManualDays(updated);
                }
              };

              const duplicateCurrentDayAsNew = () => {
                if (manualDays.length >= 7) {
                  toast.show(lang === 'en' ? 'Maximum 7 days reached.' : 'وصلت للحد الأقصى المسموح (7 أيام).');
                  return;
                }
                const nextDayNum = manualDays.length + 1;
                const cloned = {
                  dayIndex: nextDayNum,
                  title: `${currentDay.title} (نسخة)`,
                  focusArea: currentDay.focusArea,
                  isRestDay: currentDay.isRestDay,
                  exercises: JSON.parse(JSON.stringify(currentDay.exercises || [])),
                };
                setManualDays([...manualDays, cloned]);
                setManualActiveDayIdx(nextDayNum);
                toast.show(lang === 'en' ? `Day duplicated as Day ${nextDayNum}!` : `تم نسخ اليوم بنجاح كـ اليوم ${nextDayNum}!`);
              };

              const duplicateDayToNext = () => {
                const nextIdx = (dayIdx + 1) % 7;
                const updated = [...manualDays];
                updated[nextIdx] = {
                  ...updated[nextIdx],
                  title: `${currentDay.title} (نسخة)`,
                  focusArea: currentDay.focusArea,
                  isRestDay: currentDay.isRestDay,
                  exercises: JSON.parse(JSON.stringify(currentDay.exercises)),
                };
                setManualDays(updated);
                setManualActiveDayIdx(updated[nextIdx].dayIndex);
                toast.show(lang === 'en' ? `Copied to Day ${updated[nextIdx].dayIndex}` : `تم نسخ التمارين إلى اليوم ${updated[nextIdx].dayIndex}`);
              };

              const injectWarmup = () => {
                const routine = getSmartWarmupRoutine(currentDay.focusArea, currentDay.title);
                const formatted = routine.map(r => ({
                  name: r.name,
                  targetMuscle: r.targetMuscle,
                  sets: r.sets,
                  reps: r.reps,
                  weight: r.weight,
                  category: 'WARMUP',
                }));
                const updated = [...manualDays];
                updated[dayIdx].exercises = [...formatted, ...updated[dayIdx].exercises];
                setManualDays(updated);
                toast.show(lang === 'en' ? '🔥 Added warm-up routine to day!' : '🔥 تمت إضافة تمارين الإحماء لليوم بنجاح!');
              };

              const injectCooldown = () => {
                const routine = getSmartCooldownRoutine(currentDay.focusArea, currentDay.title);
                const formatted = routine.map(r => ({
                  name: r.name,
                  targetMuscle: r.targetMuscle,
                  sets: r.sets,
                  reps: r.reps,
                  weight: r.weight,
                  category: 'COOLDOWN',
                }));
                const updated = [...manualDays];
                updated[dayIdx].exercises = [...updated[dayIdx].exercises, ...formatted];
                setManualDays(updated);
                toast.show(lang === 'en' ? '🧊 Added recovery & stretching routine to day!' : '🧊 تمت إضافة تمارين الاستشفاء والإطالة لليوم بنجاح!');
              };

              // Compute weekly muscle volume
              const weeklyVolume: Record<string, { sets: number; ar: string; en: string }> = {
                chest: { sets: 0, ar: 'صدر', en: 'Chest' },
                back: { sets: 0, ar: 'ظهر', en: 'Back' },
                shoulders: { sets: 0, ar: 'أكتاف', en: 'Shoulders' },
                legs: { sets: 0, ar: 'أرجل', en: 'Legs' },
                arms: { sets: 0, ar: 'ذراعين', en: 'Arms' },
                core: { sets: 0, ar: 'بطن وكور', en: 'Core' },
              };

              manualDays.forEach((d) => {
                if (d.isRestDay || !d.exercises) return;
                d.exercises.forEach((ex: any) => {
                  const s = parseInt(String(ex.sets)) || 3;
                  const m = (ex.targetMuscle || '').toLowerCase();
                  if (m.includes('chest') || m.includes('صدر')) weeklyVolume.chest.sets += s;
                  else if (m.includes('back') || m.includes('ظهر') || m.includes('lats')) weeklyVolume.back.sets += s;
                  else if (m.includes('shoulder') || m.includes('كتف') || m.includes('أكتاف') || m.includes('delts')) weeklyVolume.shoulders.sets += s;
                  else if (m.includes('leg') || m.includes('quad') || m.includes('hamstring') || m.includes('glute') || m.includes('أرجل') || m.includes('فخذ') || m.includes('squat')) weeklyVolume.legs.sets += s;
                  else if (m.includes('bicep') || m.includes('tricep') || m.includes('باي') || m.includes('تراي') || m.includes('arm')) weeklyVolume.arms.sets += s;
                  else if (m.includes('abs') || m.includes('core') || m.includes('بطن') || m.includes('plank')) weeklyVolume.core.sets += s;
                });
              });

              return (
                <div style={{ background: 'var(--bg-card)', padding: '20px', borderRadius: '18px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  
                  {/* Current Active Day Header & Navigation */}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    background: 'var(--bg-card-hover)',
                    padding: '12px 18px',
                    borderRadius: '14px',
                    border: '1px solid var(--border-color)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '20px' }}>📌</span>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: 'var(--primary)' }}>
                          {lang === 'en'
                            ? `Currently Editing: Day ${currentDay.dayIndex || dayIdx + 1} (${getDayName(currentDay.dayIndex || dayIdx + 1)})`
                            : `أنت تعدل حالياً: اليوم ${currentDay.dayIndex || dayIdx + 1} (${getDayName(currentDay.dayIndex || dayIdx + 1)})`}
                        </h4>
                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {currentDay.isRestDay ? (lang === 'en' ? '🛌 Rest & Recovery Day' : '🛌 يوم مخصص للراحة والاستشفاء') : `🏋️ ${currentDay.title || 'تمارين اليوم'}`}
                        </span>
                      </div>
                    </div>

                    {/* Navigation buttons: Prev / Duplicate / Next */}
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={duplicateCurrentDayAsNew}
                        className="secondary-btn"
                        style={{
                          padding: '7px 12px',
                          fontSize: '12px',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                        title="نسخ هذا اليوم التدريبي بالكامل كـ يوم إضافي في الجدول"
                      >
                        <Copy size={13} />
                        <span>{lang === 'en' ? 'Clone as New Day' : 'تكرار كـ يوم جديد 📋'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={dayIdx === 0}
                        onClick={() => setManualActiveDayIdx(manualDays[dayIdx - 1]?.dayIndex || dayIdx)}
                        className="secondary-btn"
                        style={{
                          padding: '7px 14px',
                          fontSize: '12.5px',
                          borderRadius: '8px',
                          opacity: dayIdx === 0 ? 0.35 : 1,
                          cursor: dayIdx === 0 ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>{lang === 'ar' ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}{lang === 'en' ? 'Prev Day' : 'اليوم السابق'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={dayIdx >= manualDays.length - 1}
                        onClick={() => setManualActiveDayIdx(manualDays[dayIdx + 1]?.dayIndex || (dayIdx + 2))}
                        className="secondary-btn"
                        style={{
                          padding: '7px 14px',
                          fontSize: '12.5px',
                          borderRadius: '8px',
                          opacity: dayIdx >= manualDays.length - 1 ? 0.35 : 1,
                          cursor: dayIdx >= manualDays.length - 1 ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>{lang === 'en' ? 'Next Day' : 'اليوم التالي'}{lang === 'ar' ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}</span>
                      </button>
                    </div>
                  </div>

                  {/* Live Weekly Muscle Volume Breakdown */}
                  <div style={{
                    background: 'var(--bg-card-hover)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '14px',
                    padding: '12px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                      <span style={{ fontSize: '12px', fontWeight: '800', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>📊 {lang === 'en' ? 'Live Weekly Muscle Volume & Sets:' : 'تحليل الحجم العضلي الأسبوعي (مجموع الجولات):'}</span>
                      </span>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        {lang === 'en' ? '🟢 Optimal: 10-20 sets/week' : '🟢 النطاق المثالي للضخامة: 10-20 جولة/أسبوع'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {Object.entries(weeklyVolume).map(([k, v]) => {
                        const isOptimal = v.sets >= 10 && v.sets <= 20;
                        const isHigh = v.sets > 20;
                        const isLow = v.sets > 0 && v.sets < 10;
                        const badgeColor = isOptimal ? '#10b981' : isHigh ? '#f59e0b' : isLow ? '#38bdf8' : '#64748b';
                        const badgeBg = isOptimal ? 'rgba(16, 185, 129, 0.12)' : isHigh ? 'rgba(245, 158, 11, 0.12)' : isLow ? 'rgba(56, 189, 248, 0.12)' : 'rgba(100, 116, 139, 0.12)';
                        const label = lang === 'en' ? v.en : v.ar;

                        return (
                          <div
                            key={k}
                            style={{
                              background: badgeBg,
                              border: `1px solid ${badgeColor}40`,
                              borderRadius: '10px',
                              padding: '4px 10px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '11.5px',
                            }}
                          >
                            <span style={{ color: 'var(--text-secondary)' }}>{label}:</span>
                            <span style={{ fontWeight: '800', color: badgeColor }}>
                              {v.sets} {lang === 'en' ? 'sets' : 'جولات'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Active Day Target Muscles & Estimated Duration / Burn Banner */}
                  {(() => {
                    const activeMuscles = Array.from(new Set(
                      (currentDay.exercises || [])
                        .map((e: any) => e.targetMuscle)
                        .filter(Boolean)
                    ));
                    const totalDaySets = (currentDay.exercises || []).reduce((sum: number, e: any) => sum + (parseInt(String(e.sets)) || 3), 0);
                    const estMinutes = currentDay.isRestDay ? 0 : Math.max(15, Math.round(totalDaySets * 2.5 + ((currentDay.exercises || []).length > 0 ? 5 : 0)));
                    const estCalories = Math.round(estMinutes * 7.5);

                    return (
                      <div style={{
                        background: 'var(--bg-card-hover)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '14px',
                        padding: '12px 16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '12.5px', fontWeight: '800', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            🧬 {lang === 'en' ? 'Day Target Muscles:' : 'العضلات المستهدفة اليوم:'}
                          </span>
                          {activeMuscles.length > 0 ? (
                            activeMuscles.map((m: any) => (
                              <span key={m} style={{
                                background: 'rgba(0, 210, 255, 0.15)',
                                border: '1px solid rgba(0, 210, 255, 0.35)',
                                color: 'var(--text-primary)',
                                fontSize: '11px',
                                fontWeight: '700',
                                padding: '2px 8px',
                                borderRadius: '8px'
                              }}>
                                {m}
                              </span>
                            ))
                          ) : (
                            <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                              {lang === 'en' ? 'No exercises added yet' : 'لم تتم إضافة تمارين بعد'}
                            </span>
                          )}
                        </div>

                        {!currentDay.isRestDay && (currentDay.exercises || []).length > 0 && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px', fontWeight: 'bold' }}>
                            <span style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              ⏱️ {lang === 'en' ? `Est. Duration: ~${estMinutes} min` : `المدة التقديرية: ~${estMinutes} دقيقة`}
                            </span>
                            <span style={{ color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              🔥 {lang === 'en' ? `~${estCalories} kcal` : `~${estCalories} سعرة`}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Day Config & Focus Area */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 1.5fr) minmax(200px, 1.5fr) auto', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                    <div>
                      <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px', fontWeight: 'bold' }}>
                        🏷️ {lang === 'en' ? 'Day Title:' : 'عنوان اليوم التدريبي:'}
                      </label>
                      <input
                        type="text"
                        value={currentDay.title}
                        onChange={(e) => updateCurrentDay('title', e.target.value)}
                        placeholder="مثال: صدر وبايسبس..."
                        className="input-field"
                        style={{ padding: '10px 12px', borderRadius: '10px', fontSize: '13px', width: '100%' }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px', fontWeight: 'bold' }}>
                        🎯 {lang === 'en' ? 'Target Muscle Focus:' : 'التركيز العضلي الأساسي:'}
                      </label>
                      <input
                        type="text"
                        value={currentDay.focusArea}
                        onChange={(e) => updateCurrentDay('focusArea', e.target.value)}
                        placeholder="صدر، ترايسبس، أكتاف..."
                        className="input-field"
                        style={{ padding: '10px 12px', borderRadius: '10px', fontSize: '13px', width: '100%' }}
                      />
                    </div>

                    {/* Rest Day Switch */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <label style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                        {lang === 'en' ? 'Day Status:' : 'حالة اليوم:'}
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const nextRest = !currentDay.isRestDay;
                          updateCurrentDay({
                            isRestDay: nextRest,
                            title: nextRest
                              ? (lang === 'en' ? 'Rest & Recovery' : 'يوم راحة واستشفاء')
                              : (currentDay.title.includes('راحة') || currentDay.title.includes('Rest')
                                  ? (lang === 'en' ? `Day ${currentDay.dayIndex || dayIdx + 1} Workout` : `اليوم ${currentDay.dayIndex || dayIdx + 1}: تدريب ونشاط`)
                                  : currentDay.title),
                          });
                        }}
                        className={currentDay.isRestDay ? 'secondary-btn' : 'glow-btn'}
                        style={{
                          padding: '10px 16px',
                          fontSize: '13px',
                          borderRadius: '10px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <span>{currentDay.isRestDay ? '💤 يوم راحة واستشفاء' : '🏋️ يوم تمرين ونشاط'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Focus Pills */}
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                      ⚡ {lang === 'en' ? 'Quick Focus Preset:' : 'تحديد سريع للتركيز:'}
                    </span>
                    {[
                      { label: '🔥 صدر وترايسبس (Push)', title: 'دفع (صدر وترايسبس)', focus: 'صدر، ترايسبس' },
                      { label: '⚡ ظهر وبايسبس (Pull)', title: 'سحب (ظهر وبايسبس)', focus: 'ظهر، بايسبس' },
                      { label: '🦵 أرجل وبطن (Legs)', title: 'أرجل وبطن', focus: 'أرجل، بطن' },
                      { label: '💪 أكتاف وذراعين', title: 'أكتاف وذراعين', focus: 'أكتاف، ذراعين' },
                      { label: '🎯 كامل الجسم (Full Body)', title: 'كامل الجسم', focus: 'كامل الجسم' },
                      { label: '💤 راحة واستشفاء', title: 'يوم راحة واستشفاء', focus: 'استشفاء', rest: true },
                    ].map((pill, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          updateCurrentDay({
                            title: pill.title,
                            focusArea: pill.focus,
                            isRestDay: !!pill.rest,
                          });
                        }}
                        style={{
                          background: 'var(--bg-card-hover)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                          padding: '4px 10px',
                          borderRadius: '16px',
                          fontSize: '11px',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                      >
                        {pill.label}
                      </button>
                    ))}
                  </div>

                  {/* Exercises Management Section */}
                  {!currentDay.isRestDay ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <h4 style={{ fontSize: '14px', margin: 0, color: 'var(--primary)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Dumbbell size={16} />
                          <span>{lang === 'en' ? `Day Exercises (${currentDay.exercises.length})` : `تمارين اليوم التدريبي (${currentDay.exercises.length})`}</span>
                        </h4>

                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={injectWarmup}
                            className="secondary-btn"
                            style={{ padding: '6px 10px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                            title="إضافة تمارين إحماء مخصصة لهذا اليوم"
                          >
                            <span>🔥 + {lang === 'en' ? 'Warmup' : 'إحماء'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={injectCooldown}
                            className="secondary-btn"
                            style={{ padding: '6px 10px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                            title="إضافة تمارين استشفاء وإطالة لهذا اليوم"
                          >
                            <span>🧊 + {lang === 'en' ? 'Recovery' : 'استشفاء'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={duplicateDayToNext}
                            className="secondary-btn"
                            style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                            title="نسخ تمارين هذا اليوم لليوم التالي"
                          >
                            <Copy size={13} />
                            <span>{lang === 'en' ? 'Duplicate Day' : 'نسخ اليوم 📋'}</span>
                          </button>

                          {currentDay.exercises.length > 0 && (
                            <button
                              type="button"
                              onClick={clearDayExercises}
                              className="secondary-btn"
                              style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', color: '#ef4444' }}
                            >
                              <Trash2 size={13} />
                              <span>{lang === 'en' ? 'Clear' : 'تفريغ 🧹'}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setPickerMuscle('ALL');
                              setPickerEquipment('ALL');
                              setPickerQuery('');
                              setShowExercisePickerModal({ dayIdx });
                            }}
                            className="glow-btn"
                            style={{ padding: '6px 14px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '5px' }}
                            title="فتح مكتبة التمارين التفاعلية المصورة لاختيار التمارين بسهولة"
                          >
                            <Search size={13} />
                            <span>{lang === 'en' ? 'Visual Picker (+4,100) ⚡' : 'تصفح واختيار من المكتبة (+4,100) ⚡'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={addExercise}
                            className="glow-btn"
                            style={{ padding: '6px 14px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Plus size={14} />
                            <span>{lang === 'en' ? 'Add Exercise +' : 'إضافة تمرين +'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Quick 1-Click Recommended Exercises based on Day Focus */}
                      {(() => {
                        const f = (currentDay.focusArea || currentDay.title || '').toLowerCase();
                        let recs = [
                          { name_ar: 'بنش برس مستوي بالبار', name_en: 'Barbell Bench Press', muscle: 'Chest', equipment: 'Barbell' },
                          { name_ar: 'تفتيح صدر بالدمبلز', name_en: 'Dumbbell Flyes', muscle: 'Chest', equipment: 'Dumbbells' },
                          { name_ar: 'سحب ظهر عالي (لاتس)', name_en: 'Lat Pulldown', muscle: 'Back', equipment: 'Cable' },
                          { name_ar: 'سكوات بالبار', name_en: 'Barbell Squat', muscle: 'Quadriceps', equipment: 'Barbell' },
                          { name_ar: 'بايسبس كيرل دمبلز', name_en: 'Dumbbell Bicep Curl', muscle: 'Biceps', equipment: 'Dumbbells' },
                          { name_ar: 'ترايسبس حبل بالكيبل', name_en: 'Tricep Rope Pushdown', muscle: 'Triceps', equipment: 'Cable' },
                        ];

                        if (f.includes('chest') || f.includes('صدر') || f.includes('push') || f.includes('دفع')) {
                          recs = [
                            { name_ar: 'بنش برس مستوي بالبار', name_en: 'Barbell Bench Press', muscle: 'Chest', equipment: 'Barbell' },
                            { name_ar: 'بنش مائل بالدمبلز', name_en: 'Incline Dumbbell Press', muscle: 'Chest', equipment: 'Dumbbells' },
                            { name_ar: 'تفتيح وتجميع بالكيبل', name_en: 'Cable Chest Fly', muscle: 'Chest', equipment: 'Cable' },
                            { name_ar: 'ترايسبس بالكيبل لأسفل', name_en: 'Tricep Pushdown', muscle: 'Triceps', equipment: 'Cable' },
                            { name_ar: 'ضغط متوازي للصدر (ديبس)', name_en: 'Chest Dips', muscle: 'Chest', equipment: 'Bodyweight' },
                          ];
                        } else if (f.includes('back') || f.includes('ظهر') || f.includes('pull') || f.includes('سحب')) {
                          recs = [
                            { name_ar: 'سحب عالي للظهر (لاتس)', name_en: 'Lat Pulldown', muscle: 'Back', equipment: 'Cable' },
                            { name_ar: 'تجديف بالبار منحني (رو)', name_en: 'Bent-Over Barbell Row', muscle: 'Back', equipment: 'Barbell' },
                            { name_ar: 'سحب أرضي بالكيبل (سيتد رو)', name_en: 'Seated Cable Row', muscle: 'Back', equipment: 'Cable' },
                            { name_ar: 'بايسبس كيرل بالدمبلز', name_en: 'Dumbbell Curl', muscle: 'Biceps', equipment: 'Dumbbells' },
                            { name_ar: 'سحب فيس بول للكتف الخلفي', name_en: 'Face Pulls', muscle: 'Shoulders', equipment: 'Cable' },
                          ];
                        } else if (f.includes('leg') || f.includes('أرجل') || f.includes('سفلي')) {
                          recs = [
                            { name_ar: 'سكوات خلفي بالبار', name_en: 'Barbell Back Squat', muscle: 'Quadriceps', equipment: 'Barbell' },
                            { name_ar: 'دفع أرجل بجهاز المكبس', name_en: 'Leg Press', muscle: 'Quadriceps', equipment: 'Machine' },
                            { name_ar: 'ديدليفت روماني (أرجل خلفية)', name_en: 'Romanian Deadlift', muscle: 'Hamstrings', equipment: 'Barbell' },
                            { name_ar: 'فرد أرجل أمامي بالجهاز', name_en: 'Leg Extension', muscle: 'Quadriceps', equipment: 'Machine' },
                            { name_ar: 'رفع السمانة واقفاً', name_en: 'Standing Calf Raise', muscle: 'Calves', equipment: 'Machine' },
                          ];
                        } else if (f.includes('shoulder') || f.includes('كتف') || f.includes('أكتاف') || f.includes('ذراع')) {
                          recs = [
                            { name_ar: 'ضغط أكتاف بالدمبلز جالس', name_en: 'Dumbbell Shoulder Press', muscle: 'Shoulders', equipment: 'Dumbbells' },
                            { name_ar: 'رفرفة كتف جانبي بالدمبلز', name_en: 'Lateral Raise', muscle: 'Shoulders', equipment: 'Dumbbells' },
                            { name_ar: 'بايسبس هامر كيرل بالدمبلز', name_en: 'Hammer Curls', muscle: 'Biceps', equipment: 'Dumbbells' },
                            { name_ar: 'ترايسبس بالبار المتعرج (سكال كراشر)', name_en: 'Skullcrushers', muscle: 'Triceps', equipment: 'Barbell' },
                          ];
                        }

                        return (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', background: 'var(--bg-card-hover)', padding: '8px 12px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                            <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              💡 {lang === 'en' ? 'Quick 1-Click Add:' : 'إضافة سريعة بنقرة واحدة 💡:'}
                            </span>
                            {recs.map((rec, rIdx) => (
                              <button
                                key={rIdx}
                                type="button"
                                onClick={() => {
                                  const updated = [...manualDays];
                                  updated[dayIdx].exercises.push({
                                    name: lang === 'en' ? rec.name_en : rec.name_ar,
                                    targetMuscle: rec.muscle,
                                    weight: rec.equipment,
                                    sets: 3,
                                    reps: '10-12',
                                    restSeconds: 60,
                                  });
                                  setManualDays(updated);
                                }}
                                className="secondary-btn"
                                style={{ padding: '3px 8px', fontSize: '11px', borderRadius: '8px' }}
                                title={lang === 'en' ? `Click to add ${rec.name_en} to this day` : `انقر لإضافة ${rec.name_ar} لهذا اليوم فوراً`}
                              >
                                <span>+ {lang === 'en' ? rec.name_en : rec.name_ar}</span>
                              </button>
                            ))}
                          </div>
                        );
                      })()}

                      {currentDay.exercises.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '35px 20px', color: 'var(--text-muted)', fontSize: '13px', border: '1px dashed var(--border-color)', borderRadius: '14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(0, 210, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                            <Plus size={20} />
                          </div>
                          <span>{lang === 'en' ? 'No exercises in this day yet. Click Add Exercise!' : 'لم تقم بإضافة أي تمارين لهذا اليوم بعد. اضغط على زر إضافة تمرين!'}</span>
                          <button
                            type="button"
                            onClick={addExercise}
                            className="glow-btn"
                            style={{ padding: '8px 18px', fontSize: '12px' }}
                          >
                            {lang === 'en' ? 'Add First Exercise +' : 'إضافة أول تمرين +'}
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', width: '100%' }}>
                          {currentDay.exercises.map((ex: any, exIdx: number) => {
                            const isSugActive = manualRowSuggestions && manualRowSuggestions.dayIdx === dayIdx && manualRowSuggestions.exIdx === exIdx;
                            const isTimed = (ex as any).isTimed || (typeof ex.reps === 'string' && (ex.reps.includes('s') || ex.reps.includes('m') || ex.reps.includes('sec') || ex.reps.includes('ثانية') || ex.reps.includes('دقيقة')));
                            const rawCat = (ex as any).category ? String((ex as any).category).trim().toUpperCase() : '';
                            const role = (rawCat === 'WARMUP' || rawCat === 'WARM_UP' || rawCat === 'WARM-UP' || (rawCat === '' && ex.name && (ex.name.includes('إحماء') || ex.name.toLowerCase().includes('warmup') || ex.name.toLowerCase().includes('warm-up'))))
                              ? 'WARMUP'
                              : (rawCat === 'COOLDOWN' || rawCat === 'RECOVERY' || rawCat === 'STRETCH' || (rawCat === '' && ex.name && (ex.name.includes('استشفاء') || ex.name.includes('إطالة'))))
                              ? 'COOLDOWN'
                              : (rawCat === 'SUPERSET' || rawCat === 'DROIPSET')
                              ? 'SUPERSET'
                              : (rawCat === 'CARDIO' || rawCat === 'HIIT')
                              ? 'CARDIO'
                              : 'MAIN';

                            const roleStyles = {
                              MAIN: { label: lang === 'en' ? '🏋️ Main Lift' : '🏋️ أساسي', color: 'var(--primary)', bg: 'rgba(204, 255, 0, 0.12)', border: 'var(--primary)' },
                              WARMUP: { label: lang === 'en' ? '🔥 Warm-up' : '🔥 إحماء', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)', border: '#f59e0b' },
                              COOLDOWN: { label: lang === 'en' ? '🧊 Recovery' : '🧊 استشفاء', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.12)', border: '#06b6d4' },
                              SUPERSET: { label: lang === 'en' ? '⚡ Superset' : '⚡ سوبر سيت', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.12)', border: '#ec4899' },
                              CARDIO: { label: lang === 'en' ? '⏱️ Cardio' : '⏱️ كارديو', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)', border: '#10b981' },
                            }[role as string] || { label: '🏋️ أساسي', color: 'var(--primary)', bg: 'rgba(204, 255, 0, 0.12)', border: 'var(--primary)' };

                            return (
                              <div
                                key={exIdx}
                                className="glass-card"
                                style={{
                                  position: 'relative',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '12px',
                                  padding: '14px 16px',
                                  borderRadius: '16px',
                                  border: `1px solid var(--border-color)`,
                                  transition: 'all 0.2s ease',
                                  width: '100%',
                                }}
                              >
                                {/* Top Bar: Index Number, Role Selector Dropdown, Timed Badge, and Actions */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    <span style={{
                                      width: '26px',
                                      height: '26px',
                                      borderRadius: '8px',
                                      background: 'var(--border-color)',
                                      color: 'var(--text-primary)',
                                      fontSize: '12px',
                                      fontWeight: '900',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}>
                                      #{exIdx + 1}
                                    </span>

                                    <select
                                      value={role}
                                      onChange={(e) => updateExercise(exIdx, 'category', e.target.value)}
                                      style={{
                                        padding: '4px 10px',
                                        fontSize: '11.5px',
                                        fontWeight: '800',
                                        borderRadius: '20px',
                                        background: roleStyles.bg,
                                        color: roleStyles.color,
                                        border: `1px solid ${roleStyles.border}`,
                                        cursor: 'pointer',
                                        outline: 'none',
                                      }}
                                    >
                                      <option value="MAIN">🏋️ تمرين أساسي (Main Lift)</option>
                                      <option value="WARMUP">🔥 إحماء وتفعيل (Warm-up)</option>
                                      <option value="COOLDOWN">🧊 استشفاء وإطالة (Recovery)</option>
                                      <option value="SUPERSET">⚡ سوبر سيت / دروب سيت</option>
                                      <option value="CARDIO">⏱️ كارديو ولياقة (Cardio)</option>
                                    </select>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextTimed = !isTimed;
                                        updateExercise(exIdx, 'isTimed', nextTimed);
                                        if (nextTimed) {
                                          updateExercise(exIdx, 'reps', '45s');
                                        } else {
                                          updateExercise(exIdx, 'reps', '10-12');
                                        }
                                      }}
                                      style={{
                                        padding: '4px 8px',
                                        fontSize: '11px',
                                        borderRadius: '16px',
                                        cursor: 'pointer',
                                        fontWeight: 'bold',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        border: isTimed ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                                        background: isTimed ? 'rgba(0, 210, 255, 0.15)' : 'var(--bg-card-hover)',
                                        color: isTimed ? 'var(--primary)' : 'var(--text-secondary)',
                                      }}
                                      title={isTimed ? 'التبديل إلى تكرار عادي' : 'التبديل إلى مؤقت زمني'}
                                    >
                                      {isTimed ? <Timer size={12} /> : <span>🔢</span>}
                                      <span>{isTimed ? (lang === 'en' ? 'Timed' : 'مؤقت') : (lang === 'en' ? 'Reps' : 'تكرار')}</span>
                                    </button>
                                  </div>

                                  {/* Action Controls: Smart Swap, Duplicate, Reorder, Delete */}
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setManualSwapTarget({ dayIdx, exIdx, exercise: ex });
                                        setManualSwapQuery('');
                                      }}
                                      className="secondary-btn"
                                      style={{ padding: '5px 8px', fontSize: '11.5px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--primary)' }}
                                      title={lang === 'en' ? 'Smart Exercise Alternative Swap 🔄' : 'المبادلة الذكية للتمرين (بدائل فورية) 🔄'}
                                    >
                                      <span>🔄 {lang === 'en' ? 'Swap' : 'تبديل'}</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => duplicateExercise(exIdx)}
                                      className="secondary-btn"
                                      style={{ padding: '5px 8px', fontSize: '11.5px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '3px' }}
                                      title="تكرار التمرين"
                                    >
                                      <Copy size={12} />
                                    </button>

                                    <button
                                      type="button"
                                      disabled={exIdx === 0}
                                      onClick={() => moveExerciseUp(exIdx)}
                                      className="secondary-btn"
                                      style={{ padding: '5px 6px', fontSize: '11.5px', borderRadius: '8px', opacity: exIdx === 0 ? 0.3 : 1 }}
                                      title="تقديم التمرين لأعلى"
                                    >
                                      <ChevronUp size={12} />
                                    </button>

                                    <button
                                      type="button"
                                      disabled={exIdx >= currentDay.exercises.length - 1}
                                      onClick={() => moveExerciseDown(exIdx)}
                                      className="secondary-btn"
                                      style={{ padding: '5px 6px', fontSize: '11.5px', borderRadius: '8px', opacity: exIdx >= currentDay.exercises.length - 1 ? 0.3 : 1 }}
                                      title="تأخير التمرين لأسفل"
                                    >
                                      <ChevronDown size={12} />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => removeExercise(exIdx)}
                                      className="secondary-btn"
                                      style={{ padding: '5px 7px', fontSize: '11.5px', borderRadius: '8px', color: '#ef4444' }}
                                      title="حذف التمرين"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </div>

                                {/* Exercise Name Input with Autocomplete */}
                                <div style={{ position: 'relative', width: '100%' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <input
                                      type="text"
                                      value={ex.name}
                                      onChange={(e) => handleRowNameSearch(e.target.value, exIdx)}
                                      onFocus={() => ex.name && handleRowNameSearch(ex.name, exIdx)}
                                      placeholder={lang === 'en' ? 'Search 4,100+ exercises (e.g. Bench Press, Squat...)' : 'ابحث في +4,100 تمرين (مثال: بنش برس، سكوات، بايسبس...)'}
                                      className="input-field"
                                      style={{
                                        fontSize: '13.5px',
                                        fontWeight: '700',
                                        padding: '10px 14px',
                                        borderRadius: '10px',
                                        width: '100%',
                                      }}
                                    />
                                  </div>

                                  {/* Dropdown Suggestions */}
                                  {isSugActive && manualRowSuggestions.list.length > 0 && (
                                    <div
                                      className="glass-card"
                                      style={{
                                        position: 'absolute',
                                        top: 'calc(100% + 4px)',
                                        left: 0,
                                        right: 0,
                                        zIndex: 1000,
                                        maxHeight: '260px',
                                        overflowY: 'auto',
                                        borderRadius: '12px',
                                        border: '1px solid var(--primary)',
                                        background: 'var(--bg-card)',
                                        boxShadow: '0 12px 35px rgba(0,0,0,0.85)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                      }}
                                    >
                                      {manualRowSuggestions.list.map((sug) => {
                                        const isCardioOrHold = (sug.name_en && (sug.name_en.toLowerCase().includes('plank') || sug.name_en.toLowerCase().includes('run') || sug.name_en.toLowerCase().includes('treadmill') || sug.name_en.toLowerCase().includes('rower') || sug.name_en.toLowerCase().includes('jump') || sug.name_en.toLowerCase().includes('hold')));
                                        return (
                                          <div
                                            key={sug.id || sug.name_en}
                                            onClick={() => selectRowSuggestion(sug, exIdx)}
                                            style={{
                                              padding: '10px 14px',
                                              cursor: 'pointer',
                                              borderBottom: '1px solid var(--border-color)',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'space-between',
                                              transition: 'background 0.15s',
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                                            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                                          >
                                            <div>
                                              <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                                                {lang === 'ar' ? (sug.name_ar || sug.name_en) : (sug.name_en || sug.name_ar)}
                                              </div>
                                              {sug.name_en && (
                                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                                  {sug.name_en}
                                                </div>
                                              )}
                                            </div>
                                            <div style={{ display: 'flex', gap: '4px' }}>
                                              {isCardioOrHold && (
                                                <span style={{ fontSize: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', padding: '2px 6px', borderRadius: '6px' }}>
                                                  ⏱️ مؤقت
                                                </span>
                                              )}
                                              <span style={{ fontSize: '10px', background: 'rgba(0, 210, 255, 0.15)', color: 'var(--primary)', padding: '2px 6px', borderRadius: '6px' }}>
                                                {sug.muscle_ar || sug.muscle_en || 'عضلات'}
                                              </span>
                                              {sug.equipment_en && (
                                                <span style={{ fontSize: '10px', background: 'var(--bg-card-hover)', color: 'var(--text-secondary)', padding: '2px 6px', borderRadius: '6px' }}>
                                                  {sug.equipment_en}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>

                                {/* Row 2: Fluid Parameters Grid (Muscle, Equipment, Sets, Reps, Rest Interval) */}
                                <div style={{
                                  display: 'grid',
                                  gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                                  gap: '10px',
                                  alignItems: 'center',
                                  width: '100%',
                                }}>
                                  {/* Muscle Target */}
                                  <div>
                                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px', fontWeight: 'bold' }}>
                                      🎯 {lang === 'en' ? 'Muscle Target:' : 'العضلة المستهدفة:'}
                                    </label>
                                    <select
                                      value={normalizeTargetMuscle(ex.targetMuscle)}
                                      onChange={(e) => updateExercise(exIdx, 'targetMuscle', e.target.value)}
                                      className="input-field"
                                      style={{ padding: '8px 10px', fontSize: '12px', width: '100%', borderRadius: '8px' }}
                                    >
                                      <option value="Chest">الصدر (Chest)</option>
                                      <option value="Back">الظهر (Back / Lats)</option>
                                      <option value="Shoulders">الأكتاف (Shoulders)</option>
                                      <option value="Quadriceps">الأرجل الأمامية (Quads)</option>
                                      <option value="Hamstrings">الأرجل الخلفية (Hamstrings)</option>
                                      <option value="Biceps">البايسبس (Biceps)</option>
                                      <option value="Triceps">الترايسبس (Triceps)</option>
                                      <option value="Abs">عضلات البطن والكور (Abs)</option>
                                      <option value="Calves">السمانة (Calves)</option>
                                      <option value="Cardio">كارديو ولياقة (Cardio)</option>
                                      <option value="Full Body">كامل الجسم (Full Body)</option>
                                    </select>
                                  </div>

                                  {/* Equipment */}
                                  <div>
                                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px', fontWeight: 'bold' }}>
                                      🏋️ {lang === 'en' ? 'Equipment:' : 'الأداة المستخدمة:'}
                                    </label>
                                    <select
                                      value={normalizeEquipment(ex.weight)}
                                      onChange={(e) => updateExercise(exIdx, 'weight', e.target.value)}
                                      className="input-field"
                                      style={{ padding: '8px 10px', fontSize: '12px', width: '100%', borderRadius: '8px', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                                    >
                                      <option value="Barbell" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>بار حديد (Barbell)</option>
                                      <option value="Dumbbells" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>دمبلز (Dumbbells)</option>
                                      <option value="Cable" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>كيبل (Cable)</option>
                                      <option value="Machine" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>أجهزة (Machine)</option>
                                      <option value="Bodyweight" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>وزن الجسم (Bodyweight)</option>
                                      <option value="Cardio Machine" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>جهاز كارديو (Cardio)</option>
                                    </select>
                                  </div>

                                  {/* Sets Controls */}
                                  <div>
                                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px', fontWeight: 'bold' }}>
                                      🔢 {lang === 'en' ? 'Sets:' : 'الجولات:'}
                                    </label>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                      <button
                                        type="button"
                                        onClick={() => updateExercise(exIdx, 'sets', Math.max(1, (parseInt(String(ex.sets)) || 3) - 1))}
                                        style={{ width: '28px', height: '32px', borderRadius: '6px', background: 'var(--bg-card-hover)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}
                                      >
                                        -
                                      </button>
                                      <input
                                        type="number"
                                        value={ex.sets}
                                        onChange={(e) => updateExercise(exIdx, 'sets', parseInt(e.target.value) || 3)}
                                        className="input-field"
                                        style={{ padding: '6px 2px', fontSize: '12.5px', width: '40px', textAlign: 'center', borderRadius: '6px', fontWeight: 'bold' }}
                                      />
                                      <button
                                        type="button"
                                        onClick={() => updateExercise(exIdx, 'sets', (parseInt(String(ex.sets)) || 3) + 1)}
                                        style={{ width: '28px', height: '32px', borderRadius: '6px', background: 'var(--bg-card-hover)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>

                                  {/* Reps or Time Duration */}
                                  <div>
                                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px', fontWeight: 'bold' }}>
                                      ⏱️ {isTimed ? (lang === 'en' ? 'Duration:' : 'المدة الزمنية:') : (lang === 'en' ? 'Reps:' : 'التكرار:')}
                                    </label>
                                    {isTimed ? (
                                      <select
                                        value={normalizeTimedReps(ex.reps)}
                                        onChange={(e) => updateExercise(exIdx, 'reps', e.target.value)}
                                        className="input-field"
                                        style={{ padding: '7px 6px', fontSize: '12px', width: '100%', borderRadius: '8px', background: 'rgba(0, 210, 255, 0.08)', color: 'var(--primary)', fontWeight: 'bold' }}
                                      >
                                        <option value="30s" style={{ background: '#0f172a' }}>⏱️ 30 ثانية</option>
                                        <option value="45s" style={{ background: '#0f172a' }}>⏱️ 45 ثانية</option>
                                        <option value="60s" style={{ background: '#0f172a' }}>⏱️ 60 ثانية</option>
                                        <option value="90s" style={{ background: '#0f172a' }}>⏱️ 90 ثانية</option>
                                        <option value="2 mins" style={{ background: '#0f172a' }}>⏱️ 2 دقيقة</option>
                                        <option value="5 mins" style={{ background: '#0f172a' }}>⏱️ 5 دقائق</option>
                                        <option value="10 mins" style={{ background: '#0f172a' }}>⏱️ 10 دقائق</option>
                                        <option value="15 mins" style={{ background: '#0f172a' }}>⏱️ 15 دقيقة</option>
                                        <option value="20 mins" style={{ background: '#0f172a' }}>⏱️ 20 دقيقة</option>
                                      </select>
                                    ) : (
                                      <input
                                        type="text"
                                        placeholder="10-12"
                                        value={ex.reps}
                                        onChange={(e) => updateExercise(exIdx, 'reps', e.target.value)}
                                        className="input-field"
                                        style={{ padding: '7px 8px', fontSize: '12px', width: '100%', textAlign: 'center', borderRadius: '8px', fontWeight: 'bold' }}
                                      />
                                    )}
                                  </div>

                                  {/* Rest Interval Selector */}
                                  <div>
                                    <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px', fontWeight: 'bold' }}>
                                      💤 {lang === 'en' ? 'Rest Time:' : 'راحة الجولة:'}
                                    </label>
                                    <select
                                      value={normalizeRestSeconds((ex as any).restSeconds)}
                                      onChange={(e) => updateExercise(exIdx, 'restSeconds', parseInt(e.target.value) || 60)}
                                      className="input-field"
                                      style={{ padding: '7px 8px', fontSize: '12px', width: '100%', borderRadius: '8px', background: 'rgba(255,255,255,0.04)', color: 'var(--text-primary)' }}
                                    >
                                      <option value="30" style={{ background: '#0f172a' }}>30 ثانية</option>
                                      <option value="45" style={{ background: '#0f172a' }}>45 ثانية</option>
                                      <option value="60" style={{ background: '#0f172a' }}>60 ثانية (1 دقيقة)</option>
                                      <option value="90" style={{ background: '#0f172a' }}>90 ثانية (1.5 دقيقة)</option>
                                      <option value="120" style={{ background: '#0f172a' }}>120 ثانية (2 دقيقة)</option>
                                      <option value="180" style={{ background: '#0f172a' }}>180 ثانية (3 دقائق)</option>
                                    </select>
                                  </div>
                                </div>

                                {/* Row 3: 1-Click Fast Reps Preset Pills */}
                                {!isTimed && (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', paddingTop: '2px' }}>
                                    <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                                      ⚡ {lang === 'en' ? 'Quick Reps Preset:' : 'تكرار سريع بنقرة:'}
                                    </span>
                                    {[
                                      { label: '8-10 (ضخامة عضلية)', val: '8-10' },
                                      { label: '10-12 (توازن مثالي)', val: '10-12' },
                                      { label: '12-15 (تحمل وضخ)', val: '12-15' },
                                      { label: '4-6 (قوة قصوى)', val: '4-6' },
                                      { label: '15-20 (حرق ونحت)', val: '15-20' },
                                    ].map((preset, pIdx) => (
                                      <button
                                        key={pIdx}
                                        type="button"
                                        onClick={() => updateExercise(exIdx, 'reps', preset.val)}
                                        style={{
                                          background: ex.reps === preset.val ? 'rgba(0, 210, 255, 0.18)' : 'rgba(255, 255, 255, 0.04)',
                                          border: ex.reps === preset.val ? '1px solid var(--primary)' : '1px solid rgba(255, 255, 255, 0.08)',
                                          color: ex.reps === preset.val ? 'var(--primary)' : 'var(--text-secondary)',
                                          borderRadius: '12px',
                                          padding: '2px 8px',
                                          fontSize: '10.5px',
                                          cursor: 'pointer',
                                          transition: 'all 0.15s ease',
                                        }}
                                      >
                                        {preset.label}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)', fontSize: '14px', background: 'rgba(255,255,255,0.01)', borderRadius: '14px', border: '1px dashed var(--border-color)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '32px' }}>💤</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{lang === 'en' ? 'Full Rest & Recovery Day' : 'يوم راحة واستشفاء عضلي كامل'}</strong>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)', maxWidth: '450px' }}>
                        {lang === 'en' ? 'Muscles grow during rest! Ensure adequate sleep, hydration, and nutrition.' : 'تنمو العضلات أثناء فترات الاستشفاء. احرص على شرب 3-4 لتر ماء والنوم الكافي وتناول احتياج البروتين.'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Save & Cancel Footer */}
            <div style={{ display: 'flex', gap: '12px', marginTop: '6px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
              <button
                type="button"
                onClick={() => setShowManualBuilder(false)}
                className="secondary-btn"
                style={{ flex: 1, padding: '14px', borderRadius: '12px', fontSize: '14px', justifyContent: 'center' }}
              >
                {lang === 'en' ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!manualTitle.trim()) {
                    toast.show(lang === 'en' ? 'Please provide a plan title' : 'يرجى كتابة اسم للجدول التدريبي');
                    return;
                  }
                  setManualSaving(true);
                  try {
                    const isEditingExisting = !!manualEditingPlanId;
                    const targetId = manualEditingPlanId || Date.now();
                    const updatedPlanData = {
                      id: targetId,
                      title: manualTitle,
                      days: manualDays,
                      dayWorkouts: manualDays,
                    };

                    let saved;
                    if (isEditingExisting) {
                      saved = await api.updatePlanFully(targetId, updatedPlanData, true);
                    } else {
                      saved = await api.saveStructuredPlan(updatedPlanData, lang);
                    }

                    setActivePlan(saved);
                    cacheStore.set('active_plan', saved);
                    setSelectedDayIndex(1);
                    toast.show(lang === 'en' ? 'Custom workout plan saved and updated! ⚡' : 'تم حفظ وتحديث جدولك الرياضي بنجاح! ⚡');
                    setShowManualBuilder(false);
                    fetchHistory();
                    fetchActivePlan();
                  } catch (err: any) {
                    toast.show(err.message || (lang === 'en' ? 'Failed to save custom plan' : 'فشل حفظ الجدول اليدوي'));
                  } finally {
                    setManualSaving(false);
                  }
                }}
                disabled={manualSaving}
                className="glow-btn"
                style={{ flex: 2, padding: '14px', borderRadius: '12px', fontSize: '15px', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <Sparkles size={18} />
                <span>{manualSaving ? (lang === 'en' ? 'Saving & Activating...' : 'جاري الحفظ والتفعيل...') : (lang === 'en' ? 'Save & Activate Custom Plan ⚡' : 'حفظ وتفعيل الجدول اليدوي ⚡')}</span>
              </button>
            </div>
          </div>
        </div>

  );
};
