import React, { useMemo, useState } from 'react';
import { Dumbbell, Check, Plus, SlidersHorizontal, Search, X } from 'lucide-react';
import { ExerciseImage } from '../ExerciseImage';
import type { AppLang } from '../../types/domain';

export interface PickerExerciseOption {
  id?: string | number;
  name?: string;
  name_en?: string;
  name_ar?: string;
  muscle_en?: string;
  muscle_ar?: string;
  targetMuscle?: string;
  equipment?: string;
  equipment_en?: string;
  equipment_ar?: string;
  image_url?: string;
  gif_url?: string;
  instructions_ar?: string;
  instructions_en?: string;
}

export interface SelectedPickerExercise {
  id: number;
  name: string;
  targetMuscle: string;
  weight: string;
  imageUrl: string;
  sets: number;
  reps: string;
  restSeconds: number;
  exerciseTips: string;
}

interface ExercisePickerModalProps {
  lang: AppLang;
  isReplaceMode: boolean;
  pickerMuscle: string;
  setPickerMuscle: (muscle: string) => void;
  pickerEquipment: string;
  setPickerEquipment: (eq: string) => void;
  pickerQuery: string;
  setPickerQuery: (q: string) => void;
  libraryExercises: PickerExerciseOption[];
  onSelectExercise: (selected: SelectedPickerExercise) => void;
  onSelectMultipleExercises?: (selectedList: SelectedPickerExercise[]) => void;
  onClose: () => void;
}

const MUSCLE_TABS = (lang: AppLang) => [
  { key: 'ALL', label: lang === 'en' ? 'All' : 'الكل' },
  { key: 'Chest', label: lang === 'en' ? 'Chest' : 'الصدر' },
  { key: 'Back', label: lang === 'en' ? 'Back' : 'الظهر' },
  { key: 'Shoulders', label: lang === 'en' ? 'Shoulders' : 'الأكتاف' },
  { key: 'Quadriceps', label: lang === 'en' ? 'Legs' : 'الأرجل' },
  { key: 'Hamstrings', label: lang === 'en' ? 'Hamstrings' : 'الفخذ الخلفي' },
  { key: 'Biceps', label: lang === 'en' ? 'Biceps' : 'البايسبس' },
  { key: 'Triceps', label: lang === 'en' ? 'Triceps' : 'الترايسبس' },
  { key: 'Abs', label: lang === 'en' ? 'Abs' : 'البطن' },
  { key: 'Calves', label: lang === 'en' ? 'Calves' : 'السمانة' },
  { key: 'Cardio', label: lang === 'en' ? 'Cardio' : 'كارديو' },
];

const EQUIPMENT_PILLS = (lang: AppLang) => [
  { key: 'ALL', label: lang === 'en' ? 'All' : 'الكل' },
  { key: 'Dumbbells', label: lang === 'en' ? 'Dumbbells' : 'دمبلز' },
  { key: 'Barbell', label: lang === 'en' ? 'Barbell' : 'بار' },
  { key: 'Cable', label: lang === 'en' ? 'Cable' : 'كيبل' },
  { key: 'Machine', label: lang === 'en' ? 'Machine' : 'أجهزة' },
  { key: 'Bodyweight', label: lang === 'en' ? 'Bodyweight' : 'وزن الجسم' },
];

const POPULAR_STAPLES = [
  'bench press',
  'incline dumbbell press',
  'barbell squat',
  'deadlift',
  'lat pulldown',
  'shoulder press',
  'lateral raise',
  'bicep curl',
  'triceps pushdown',
  'leg press',
];

const RECENT_PICKER_KEY = 'bm_recent_picked_exercises';

function saveRecentPickedNames(names: string[]) {
  try {
    const prev: string[] = JSON.parse(localStorage.getItem(RECENT_PICKER_KEY) || '[]');
    const merged = Array.from(new Set([...names, ...prev])).slice(0, 8);
    localStorage.setItem(RECENT_PICKER_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage error
  }
}

function getRecentPickedNames(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_PICKER_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getVerifiedPriorityScore(ex: PickerExerciseOption): number {
  const nameEn = (ex.name_en || ex.name || '').toLowerCase();
  const img = ex.image_url || ex.gif_url || '';
  let score = 0;
  if (img && !img.includes('unsplash.com')) score += 2;
  // Exact folder match (e.g. Bench_Press matches "bench press") scores higher than loose fallback
  const folder = img.split('/exercises/')[1]?.split('/')[0]?.replace(/_/g, ' ').toLowerCase() || '';
  if (folder && (nameEn.includes(folder) || folder.includes(nameEn))) score += 3;
  if (POPULAR_STAPLES.some((s) => nameEn.includes(s))) score += 4;
  return score;
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  lang,
  isReplaceMode,
  pickerMuscle,
  setPickerMuscle,
  pickerEquipment,
  setPickerEquipment,
  pickerQuery,
  setPickerQuery,
  libraryExercises,
  onSelectExercise,
  onSelectMultipleExercises,
  onClose,
}) => {
  const isAr = lang === 'ar';
  const [showEquipmentFilter, setShowEquipmentFilter] = useState(pickerEquipment !== 'ALL');
  const [selectedItems, setSelectedItems] = useState<Record<string, SelectedPickerExercise>>({});

  const recentNames = useMemo(() => getRecentPickedNames(), []);

  const toSelectedPayload = (item: PickerExerciseOption, offset = 0): SelectedPickerExercise => {
    const nameAr = item.name_ar || item.name_en || item.name || 'تمرين';
    const nameEn = item.name_en || item.name || 'Exercise';
    const img = item.image_url || item.gif_url || '';
    return {
      id: Date.now() + offset,
      name: lang === 'en' ? nameEn : nameAr,
      targetMuscle: item.muscle_en || item.targetMuscle || 'Chest',
      weight: item.equipment_en || item.equipment || 'Dumbbells',
      imageUrl: img,
      sets: 3,
      reps: '10-12',
      restSeconds: 60,
      exerciseTips: item.instructions_ar || item.instructions_en || '',
    };
  };

  const filteredList = useMemo(() => {
    const q = pickerQuery
      .toLowerCase()
      .trim()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي');
    const qWords = q.split(/\s+/).filter(Boolean);

    let list = libraryExercises || [];

    if (pickerMuscle !== 'ALL') {
      const normPickerM = pickerMuscle.toLowerCase();
      list = list.filter((ex) => {
        const mEn = (ex.muscle_en || ex.targetMuscle || '').toLowerCase();
        const mAr = (ex.muscle_ar || '').toLowerCase();
        return mEn.includes(normPickerM) || normPickerM.includes(mEn) || mAr.includes(normPickerM);
      });
    }

    if (pickerEquipment !== 'ALL') {
      const normPickerEq = pickerEquipment.toLowerCase();
      list = list.filter((ex) => {
        const eqEn = (ex.equipment_en || ex.equipment || '').toLowerCase();
        const eqAr = (ex.equipment_ar || '').toLowerCase();
        return eqEn.includes(normPickerEq) || eqAr.includes(normPickerEq);
      });
    }

    if (qWords.length > 0) {
      list = list.filter((ex) => {
        const nameAr = (ex.name_ar || ex.name || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
        const nameEn = (ex.name_en || ex.name || '').toLowerCase();
        const muscleAr = (ex.muscle_ar || '').toLowerCase();
        const muscleEn = (ex.muscle_en || ex.targetMuscle || '').toLowerCase();
        const combined = `${nameAr} ${nameEn} ${muscleAr} ${muscleEn}`;
        return qWords.every((w) => combined.includes(w));
      });
    }

    // Sort verified-media & popular gym staples first so the cleanest exercises always appear on top
    return [...list]
      .sort((a, b) => getVerifiedPriorityScore(b) - getVerifiedPriorityScore(a))
      .slice(0, 45);
  }, [libraryExercises, pickerMuscle, pickerEquipment, pickerQuery]);

  const selectedCount = Object.keys(selectedItems).length;

  const handleRowClick = (item: PickerExerciseOption, key: string) => {
    const payload = toSelectedPayload(item, Object.keys(selectedItems).length);
    if (isReplaceMode || !onSelectMultipleExercises) {
      saveRecentPickedNames([payload.name]);
      onSelectExercise(payload);
      return;
    }

    setSelectedItems((prev) => {
      const next = { ...prev };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = payload;
      }
      return next;
    });
  };

  const handleConfirmBatch = () => {
    const list = Object.values(selectedItems);
    if (list.length === 0) return;
    saveRecentPickedNames(list.map((i) => i.name));
    if (onSelectMultipleExercises) {
      onSelectMultipleExercises(list);
    } else {
      list.forEach((ex) => onSelectExercise(ex));
    }
    setSelectedItems({});
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(5, 7, 16, 0.86)',
        backdropFilter: 'blur(10px)',
        zIndex: 1400,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '12px',
      }}
      onClick={onClose}
    >
      <div
        className="glass-card plan-architect-modal"
        style={{
          width: '100%',
          maxWidth: '720px',
          maxHeight: '90vh',
          borderRadius: '22px',
          padding: '18px',
          border: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          boxShadow: 'var(--glass-shadow)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Slim Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'rgba(0, 210, 255, 0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
              <Dumbbell size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '15.5px', fontWeight: '900', margin: 0, color: 'var(--text-primary)' }}>
                {isReplaceMode
                  ? isAr
                    ? 'اختر التمرين البديل'
                    : 'Choose Replacement Exercise'
                  : isAr
                  ? 'إضافة تمارين لليوم (تحديد متعدد)'
                  : 'Add Exercises (Multi-Select)'}
              </h3>
              <p style={{ fontSize: '11px', color: 'var(--text-secondary)', margin: 0 }}>
                {isReplaceMode
                  ? isAr
                    ? 'انقر على التمرين للاستبدال الفوري'
                    : 'Tap any exercise to swap instantly'
                  : isAr
                  ? 'حدد عدة تمارين ثم اضغط إضافة مرة واحدة ⚡'
                  : 'Tap multiple exercises, then add all at once ⚡'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="secondary-btn"
            style={{ width: '32px', height: '32px', borderRadius: '50%', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Search + Collapsible Equipment Filter Toggle */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', top: '50%', insetInlineStart: '12px', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
            <input
              type="text"
              placeholder={isAr ? 'ابحث باسم التمرين أو العضلة...' : 'Search exercise or muscle...'}
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              className="input-field"
              style={{ padding: '10px 14px', paddingInlineStart: '36px', fontSize: '13px', borderRadius: '12px', width: '100%' }}
              autoFocus
            />
          </div>
          <button
            type="button"
            onClick={() => setShowEquipmentFilter((v) => !v)}
            className="secondary-btn"
            style={{
              padding: '10px 12px',
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              borderColor: showEquipmentFilter || pickerEquipment !== 'ALL' ? 'var(--primary)' : 'var(--border-color)',
              color: showEquipmentFilter || pickerEquipment !== 'ALL' ? 'var(--primary)' : 'var(--text-secondary)',
            }}
          >
            <SlidersHorizontal size={14} />
            <span>{isAr ? 'الأداة' : 'Gear'}</span>
          </button>
        </div>

        {/* Horizontal Muscle Filter Chips */}
        <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px', scrollbarWidth: 'none' }}>
          {MUSCLE_TABS(lang).map((tab) => {
            const isActive = pickerMuscle === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setPickerMuscle(tab.key)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '999px',
                  fontSize: '11.5px',
                  fontWeight: isActive ? 800 : 600,
                  cursor: 'pointer',
                  border: isActive ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                  background: isActive ? 'rgba(0, 210, 255, 0.16)' : 'rgba(255,255,255,0.03)',
                  color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                  whiteSpace: 'nowrap',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Collapsible Equipment Pills */}
        {showEquipmentFilter && (
          <div className="animated-fade" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {EQUIPMENT_PILLS(lang).map((eq) => {
              const isActive = pickerEquipment === eq.key;
              return (
                <button
                  key={eq.key}
                  type="button"
                  onClick={() => setPickerEquipment(eq.key)}
                  style={{
                    padding: '5px 11px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    cursor: 'pointer',
                    border: isActive ? '1px solid #10b981' : '1px solid var(--border-color)',
                    background: isActive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255,255,255,0.02)',
                    color: isActive ? '#10b981' : 'var(--text-secondary)',
                    fontWeight: isActive ? 800 : 500,
                  }}
                >
                  {eq.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Recent Picks Quick Strip (only when search is empty) */}
        {!pickerQuery && recentNames.length > 0 && (
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', alignItems: 'center', scrollbarWidth: 'none' }}>
            <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', whiteSpace: 'nowrap', fontWeight: 700 }}>
              🕒 {isAr ? 'مؤخراً:' : 'Recent:'}
            </span>
            {recentNames.slice(0, 5).map((rName) => (
              <button
                key={rName}
                type="button"
                onClick={() => setPickerQuery(rName)}
                style={{
                  padding: '3px 9px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {rName}
              </button>
            ))}
          </div>
        )}

        {/* Clean Compact Exercise Rows */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            flex: 1,
            overflowY: 'auto',
            paddingInlineEnd: '2px',
          }}
        >
          {filteredList.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-secondary)' }}>
              <span style={{ fontSize: '28px' }}>🔍</span>
              <p style={{ margin: '8px 0 0 0', fontSize: '13px' }}>
                {isAr ? 'لم نجد تمارين مطابقة. جرب كلمة بحث أخرى.' : 'No matching exercises found. Try another query.'}
              </p>
            </div>
          ) : (
            filteredList.map((item, idx) => {
              const itemKey = String(item.id || `${item.name_en || item.name}_${idx}`);
              const isSelected = Boolean(selectedItems[itemKey]);
              const nameAr = item.name_ar || item.name_en || item.name || 'تمرين';
              const nameEn = item.name_en || item.name || 'Exercise';
              const muscle = (isAr ? item.muscle_ar : item.muscle_en) || item.muscle_ar || item.muscle_en || item.targetMuscle || '';
              const equip = (isAr ? item.equipment_ar : item.equipment_en) || item.equipment_ar || item.equipment_en || item.equipment || '';
              const img = item.image_url || item.gif_url || '';

              return (
                <div
                  key={itemKey}
                  onClick={() => handleRowClick(item, itemKey)}
                  style={{
                    padding: '9px 12px',
                    borderRadius: '14px',
                    border: isSelected ? '1.5px solid #10b981' : '1px solid var(--border-color)',
                    background: isSelected ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.025)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ width: '46px', height: '46px', borderRadius: '10px', overflow: 'hidden', background: '#060a16', flexShrink: 0, border: '1px solid rgba(255,255,255,0.08)' }}>
                    <ExerciseImage src={img} alt={nameEn} muscle={item.muscle_en || item.targetMuscle} autoAnimate={false} />
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {isAr ? nameAr : nameEn}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {muscle}{equip ? ` • ${equip}` : ''}
                    </div>
                  </div>

                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      background: isSelected ? '#10b981' : 'rgba(0, 210, 255, 0.14)',
                      color: isSelected ? '#050710' : 'var(--primary)',
                      border: isSelected ? 'none' : '1px solid rgba(0, 210, 255, 0.35)',
                    }}
                  >
                    {isSelected ? <Check size={16} strokeWidth={3} /> : <Plus size={16} />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Multi-Select Confirm Bar */}
        {!isReplaceMode && selectedCount > 0 && (
          <div
            className="animated-fade"
            style={{
              paddingTop: '10px',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedItems({})}
              className="secondary-btn"
              style={{ padding: '11px 14px', fontSize: '12px', borderRadius: '12px' }}
            >
              {isAr ? 'مسح' : 'Clear'}
            </button>
            <button
              type="button"
              onClick={handleConfirmBatch}
              className="glow-btn shimmer-glow"
              style={{
                flex: 1,
                padding: '12px 18px',
                fontSize: '14px',
                fontWeight: 900,
                borderRadius: '12px',
                justifyContent: 'center',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Check size={17} />
              <span>
                {isAr
                  ? `إضافة (${selectedCount}) ${selectedCount === 1 ? 'تمرين' : 'تمارين'} إلى اليوم`
                  : `Add (${selectedCount}) ${selectedCount === 1 ? 'Exercise' : 'Exercises'} to Day`}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
