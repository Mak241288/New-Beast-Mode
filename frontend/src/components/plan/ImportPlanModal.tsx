import React from 'react';
import { CheckCircle2, Library, RotateCcw, Search, Sparkles, Trash2, Upload, AlertTriangle } from 'lucide-react';
import { ExerciseImage } from '../ExerciseImage';
import type { ExerciseMatchSuggestion } from '../../utils/exerciseMatcher';

interface ImportPlanModalProps {
  lang: 'ar' | 'en';
  importPreview: any;
  setImportPreview: (val: any) => void;
  importLoading: boolean;
  fileLoading: boolean;
  fillRestDays: boolean;
  onToggleFillRestDays: (checked: boolean) => void;
  previewDayIndex: number;
  setPreviewDayIndex: (idx: number) => void;
  getDayName: (dayIndex: number) => string;
  previewSuggestions: { dayIdx: number; exIdx: number; list: any[] } | null;
  setPreviewSuggestions: (val: { dayIdx: number; exIdx: number; list: any[] } | null) => void;
  handleNameChange: (val: string, mode: 'edit' | 'custom' | 'preview', dayIdx?: number, exIdx?: number) => void;
  handleSelectSuggestion: (item: any, mode: 'edit' | 'custom' | 'preview', dayIdx?: number, exIdx?: number) => void;
  handleUpdatePreviewEx: (dayIdx: number, exIdx: number, field: string, value: any) => void;
  handleSmartFillPreviewEx: (dayIdx: number, exIdx: number) => void;
  onApplyInlineChip: (dayIdx: number, exIdx: number, suggestion: ExerciseMatchSuggestion) => void;
  onRevertOriginalName: (dayIdx: number, exIdx: number) => void;
  onAutoMatchAll: () => void;
  onOpenLibraryPickerForPreview: (dayIdx: number, exIdx?: number) => void;
  onConfirmImport: () => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  importListText: string;
  setImportListText: (text: string) => void;
  onImportBulk: () => void;
  onClose: () => void;
  labels: {
    importBtn: string;
    loading: string;
    cancel: string;
  };
}

export const ImportPlanModal: React.FC<ImportPlanModalProps> = ({
  lang,
  importPreview,
  setImportPreview,
  importLoading,
  fileLoading,
  fillRestDays,
  onToggleFillRestDays,
  previewDayIndex,
  setPreviewDayIndex,
  getDayName,
  previewSuggestions,
  setPreviewSuggestions,
  handleNameChange,
  handleSelectSuggestion,
  handleUpdatePreviewEx,
  handleSmartFillPreviewEx,
  onApplyInlineChip,
  onRevertOriginalName,
  onAutoMatchAll,
  onOpenLibraryPickerForPreview,
  onConfirmImport,
  onFileUpload,
  importListText,
  setImportListText,
  onImportBulk,
  onClose,
  labels,
}) => {
  const isEn = lang === 'en';

  // Compute live library match ratio across all preview days
  const matchSummary = React.useMemo(() => {
    if (!importPreview?.days) return { matched: 0, total: 0 };
    let matched = 0;
    let total = 0;
    for (const d of importPreview.days) {
      if (d.isRestDay || !Array.isArray(d.exercises)) continue;
      for (const ex of d.exercises) {
        total += 1;
        if (ex.matchStatus === 'matched' || ex.matchedCatalogId || ex.imageUrl) {
          matched += 1;
        }
      }
    }
    return { matched, total };
  }, [importPreview]);

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(5, 7, 16, 0.9)',
        backdropFilter: 'blur(10px)',
        zIndex: 1100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={() => {
        if (!importLoading) onClose();
      }}
    >
      <div
        className="glass-panel animated-fade"
        style={{
          width: '100%',
          maxWidth: importPreview ? '780px' : '520px',
          padding: '22px',
          border: '1px solid var(--primary)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          maxHeight: '92vh',
          borderRadius: '20px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 800, margin: 0 }}>
            {importPreview
              ? isEn
                ? 'Review & Match With Exercise Library'
                : 'مراجعة ومطابقة الجدول مع مكتبة التمارين'
              : labels.importBtn}
          </h3>

          {importPreview && matchSummary.total > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 800,
                  padding: '4px 10px',
                  borderRadius: '999px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  background:
                    matchSummary.matched === matchSummary.total
                      ? 'rgba(16, 185, 129, 0.14)'
                      : 'rgba(245, 158, 11, 0.14)',
                  border:
                    matchSummary.matched === matchSummary.total
                      ? '1px solid rgba(16, 185, 129, 0.4)'
                      : '1px solid rgba(245, 158, 11, 0.4)',
                  color: matchSummary.matched === matchSummary.total ? '#10b981' : '#f59e0b',
                }}
              >
                {matchSummary.matched === matchSummary.total ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                <span>
                  {isEn
                    ? `${matchSummary.matched}/${matchSummary.total} Linked to Library`
                    : `${matchSummary.matched} / ${matchSummary.total} مطابق من المكتبة`}
                </span>
              </span>

              <button
                type="button"
                onClick={onAutoMatchAll}
                className="secondary-btn"
                style={{
                  padding: '5px 10px',
                  fontSize: '11.5px',
                  borderRadius: '9px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  borderColor: 'rgba(16, 185, 129, 0.35)',
                  color: 'var(--primary)',
                }}
              >
                <Sparkles size={13} />
                <span>{isEn ? 'Auto-Match All' : 'مطابقة الكل ✨'}</span>
              </button>
            </div>
          )}
        </div>

        {importPreview ? (
          // STEP 2: Preview, 1-Tap Library Chips & Batch Library Add
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', overflowY: 'auto', flex: 1, paddingRight: '4px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <label style={{ fontSize: '12px', fontWeight: 700 }}>
                {isEn ? 'Workout Plan Title' : 'مسمى خطة التمارين'}
              </label>
              <input
                type="text"
                className="input-field"
                value={importPreview.title}
                onChange={(e) => setImportPreview({ ...importPreview, title: e.target.value })}
              />
            </div>

            {/* Auto fill remaining days checkbox */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '2px 0' }}>
              <input
                type="checkbox"
                id="toggle-fill-rest-days"
                checked={fillRestDays}
                onChange={(e) => onToggleFillRestDays(e.target.checked)}
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <label htmlFor="toggle-fill-rest-days" style={{ fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
                {isEn ? 'Fill remaining week days as rest days automatically' : 'إكمال باقي أيام الأسبوع كأيام راحة تلقائياً'}
              </label>
            </div>

            {/* Horizontal tabs for preview days */}
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', borderBottom: '1px solid var(--border-color)' }}>
              {importPreview.days.map((day: any, dayIdx: number) => {
                const isActive = day.dayIndex === previewDayIndex;
                const dayUnmatched = (day.exercises || []).filter(
                  (ex: any) => !(ex.matchStatus === 'matched' || ex.matchedCatalogId || ex.imageUrl)
                ).length;
                return (
                  <button
                    key={dayIdx}
                    type="button"
                    onClick={() => setPreviewDayIndex(day.dayIndex)}
                    className={isActive ? 'glow-btn' : 'secondary-btn'}
                    style={{
                      padding: '6px 12px',
                      fontSize: '12px',
                      minWidth: '108px',
                      justifyContent: 'center',
                      borderRadius: '9px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <span>
                      {isEn ? `Day ${day.dayIndex} (${getDayName(day.dayIndex)})` : `اليوم ${day.dayIndex} (${getDayName(day.dayIndex)})`}
                    </span>
                    {!day.isRestDay && dayUnmatched > 0 && (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 900,
                          padding: '1px 5px',
                          borderRadius: '999px',
                          background: 'rgba(245, 158, 11, 0.25)',
                          color: isActive ? '#060913' : '#f59e0b',
                        }}
                      >
                        {dayUnmatched}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Day View inside Preview */}
            {(() => {
              const dayIdx = importPreview.days.findIndex((d: any) => d.dayIndex === previewDayIndex);
              if (dayIdx === -1) return null;
              const day = importPreview.days[dayIdx];

              return (
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: '14px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
                      <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        {isEn ? 'Day Title' : 'عنوان اليوم'}
                      </label>
                      <input
                        type="text"
                        value={day.title}
                        onChange={(e) => {
                          const updatedDays = [...importPreview.days];
                          updatedDays[dayIdx].title = e.target.value;
                          setImportPreview({ ...importPreview, days: updatedDays });
                        }}
                        className="input-field"
                        style={{ fontSize: '13px', padding: '8px' }}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '15px' }}>
                      <input
                        type="checkbox"
                        id={`preview-rest-${dayIdx}`}
                        checked={!!day.isRestDay}
                        onChange={(e) => {
                          const updatedDays = [...importPreview.days];
                          updatedDays[dayIdx].isRestDay = e.target.checked;
                          if (e.target.checked) {
                            updatedDays[dayIdx].exercises = [];
                          }
                          setImportPreview({ ...importPreview, days: updatedDays });
                        }}
                      />
                      <label htmlFor={`preview-rest-${dayIdx}`} style={{ fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
                        {isEn ? 'Rest Day' : 'يوم راحة'}
                      </label>
                    </div>
                  </div>

                  {day.isRestDay ? (
                    <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                      🧘‍♂️ {isEn ? 'Rest Day (No exercises)' : 'يوم راحة (بدون تمارين)'}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <label style={{ fontSize: '11.5px', color: 'var(--text-secondary)', fontWeight: 700 }}>
                          {isEn ? `Exercises (${(day.exercises || []).length})` : `التمارين (${(day.exercises || []).length})`}
                        </label>
                        <button
                          type="button"
                          onClick={() => onOpenLibraryPickerForPreview(dayIdx)}
                          className="glow-btn"
                          style={{
                            padding: '6px 12px',
                            fontSize: '11.5px',
                            borderRadius: '9px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <Library size={13} />
                          <span>{isEn ? '+ Add Multiple from Library' : '+ إضافة من المكتبة دفعة واحدة'}</span>
                        </button>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {(day.exercises || []).map((ex: any, exIdx: number) => {
                          const isMatched = Boolean(ex.matchStatus === 'matched' || ex.matchedCatalogId || ex.imageUrl);
                          const inlineChips: ExerciseMatchSuggestion[] = Array.isArray(ex.matchSuggestions)
                            ? ex.matchSuggestions
                            : [];

                          return (
                            <div
                              key={exIdx}
                              style={{
                                background: isMatched ? 'rgba(16, 185, 129, 0.04)' : 'rgba(245, 158, 11, 0.05)',
                                padding: '10px',
                                borderRadius: '11px',
                                border: isMatched
                                  ? '1px solid rgba(16, 185, 129, 0.25)'
                                  : '1px solid rgba(245, 158, 11, 0.35)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '8px',
                              }}
                            >
                              <div className="table-scroll-container">
                                <div
                                  style={{
                                    minWidth: '580px',
                                    display: 'grid',
                                    gridTemplateColumns: '38px 2.4fr 64px 86px 1.2fr auto auto auto',
                                    gap: '7px',
                                    alignItems: 'center',
                                    position: 'relative',
                                  }}
                                >
                                  {/* Thumbnail + match dot */}
                                  <div style={{ position: 'relative', width: '36px', height: '36px', borderRadius: '8px', overflow: 'hidden', background: '#0e111a' }}>
                                    <ExerciseImage
                                      src={ex.imageUrl}
                                      alt={ex.name || 'Exercise'}
                                      muscle={ex.targetMuscle}
                                    />
                                    <span
                                      title={isMatched ? (isEn ? 'Linked to Library' : 'مطابق من المكتبة') : (isEn ? 'Needs Review' : 'يحتاج اختيار من المكتبة')}
                                      style={{
                                        position: 'absolute',
                                        bottom: '2px',
                                        right: '2px',
                                        width: '9px',
                                        height: '9px',
                                        borderRadius: '50%',
                                        background: isMatched ? '#10b981' : '#f59e0b',
                                        border: '1.5px solid #0b0f1c',
                                      }}
                                    />
                                  </div>

                                  <div style={{ position: 'relative' }}>
                                    <input
                                      type="text"
                                      value={ex.name}
                                      onChange={(e) => handleNameChange(e.target.value, 'preview', dayIdx, exIdx)}
                                      onBlur={() => setTimeout(() => setPreviewSuggestions(null), 200)}
                                      placeholder={isEn ? 'Exercise Name' : 'اسم التمرين'}
                                      className="input-field"
                                      style={{ fontSize: '12px', padding: '6px 8px', width: '100%' }}
                                    />
                                    {previewSuggestions && previewSuggestions.dayIdx === dayIdx && previewSuggestions.exIdx === exIdx && previewSuggestions.list.length > 0 && (
                                      <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#0e111a', border: '1px solid var(--border-color)', borderRadius: '8px', zIndex: 1200, maxHeight: '150px', overflowY: 'auto', marginTop: '4px' }}>
                                        {previewSuggestions.list.map((item) => (
                                          <div
                                            key={item.id}
                                            onClick={() => handleSelectSuggestion(item, 'preview', dayIdx, exIdx)}
                                            style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '11px', color: 'var(--text-primary)' }}
                                            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
                                            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                                          >
                                            {isEn ? (item.name_en || item.name_ar) : (item.name_ar || item.name_en)}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  <input
                                    type="number"
                                    value={ex.sets}
                                    onChange={(e) => handleUpdatePreviewEx(dayIdx, exIdx, 'sets', parseInt(e.target.value, 10) || 3)}
                                    placeholder="Sets"
                                    className="input-field"
                                    style={{ fontSize: '12px', padding: '6px', textAlign: 'center' }}
                                  />
                                  <input
                                    type="text"
                                    value={ex.reps}
                                    onChange={(e) => handleUpdatePreviewEx(dayIdx, exIdx, 'reps', e.target.value)}
                                    placeholder="Reps"
                                    className="input-field"
                                    style={{ fontSize: '12px', padding: '6px' }}
                                  />
                                  <input
                                    type="text"
                                    value={ex.targetMuscle}
                                    onChange={(e) => handleUpdatePreviewEx(dayIdx, exIdx, 'targetMuscle', e.target.value)}
                                    placeholder="Muscle"
                                    className="input-field"
                                    style={{ fontSize: '12px', padding: '6px' }}
                                  />

                                  {/* Pick exact exercise from full 4,100+ library */}
                                  <button
                                    type="button"
                                    onClick={() => onOpenLibraryPickerForPreview(dayIdx, exIdx)}
                                    className="secondary-btn"
                                    title={isEn ? 'Pick from Exercise Library' : 'اختيار من مكتبة التمارين'}
                                    style={{ padding: '6px 8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                  >
                                    <Search size={12} color="var(--secondary)" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleSmartFillPreviewEx(dayIdx, exIdx)}
                                    className="secondary-btn"
                                    title={isEn ? 'Smart Match' : 'مطابقة ذكية'}
                                    style={{ padding: '6px 8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                  >
                                    <Sparkles size={12} color="var(--primary)" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updatedDays = [...importPreview.days];
                                      updatedDays[dayIdx].exercises.splice(exIdx, 1);
                                      setImportPreview({ ...importPreview, days: updatedDays });
                                    }}
                                    style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '4px' }}
                                    aria-label={isEn ? 'Remove exercise' : 'حذف التمرين'}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>

                              {/* Before -> After Match Confirmation Strip (with 1-Click Revert & Alternatives) */}
                              {isMatched &&
                                typeof ex.originalName === 'string' &&
                                ex.originalName.trim() !== '' &&
                                ex.originalName.trim().toLowerCase() !== String(ex.name || '').trim().toLowerCase() && (() => {
                                  const altChips = inlineChips
                                    .filter((c) => c.id !== ex.matchedCatalogId && c.name !== ex.name)
                                    .slice(0, 2);
                                  const confPct =
                                    typeof ex.matchConfidence === 'number' && ex.matchConfidence > 0
                                      ? Math.round(ex.matchConfidence * 100)
                                      : null;
                                  return (
                                    <div
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '8px',
                                        flexWrap: 'wrap',
                                        paddingTop: '6px',
                                        borderTop: '1px dashed rgba(16, 185, 129, 0.25)',
                                        fontSize: '11px',
                                      }}
                                    >
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', color: 'var(--text-secondary)' }}>
                                        <span>{isEn ? 'From file:' : 'من ملفك:'}</span>
                                        <span
                                          style={{
                                            padding: '1px 7px',
                                            borderRadius: '6px',
                                            background: 'rgba(255,255,255,0.06)',
                                            color: 'var(--text-primary)',
                                            fontWeight: 700,
                                          }}
                                        >
                                          {ex.originalName}
                                        </span>
                                        <span style={{ color: '#10b981', fontWeight: 800 }}>
                                          {isEn ? '→' : '←'} {isEn ? 'Matched' : 'طوبق'}
                                          {confPct ? ` (${confPct}%)` : ''}
                                        </span>
                                      </div>

                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                        {altChips.map((chip) => (
                                          <button
                                            key={chip.id}
                                            type="button"
                                            onClick={() => onApplyInlineChip(dayIdx, exIdx, chip)}
                                            className="secondary-btn"
                                            style={{
                                              padding: '2px 8px',
                                              fontSize: '10.5px',
                                              borderRadius: '999px',
                                              borderColor: 'rgba(0, 210, 255, 0.3)',
                                              color: 'var(--text-secondary)',
                                            }}
                                            title={isEn ? 'Switch to this library alternative' : 'التبديل لهذا البديل من المكتبة'}
                                          >
                                            ↻ {chip.name}
                                          </button>
                                        ))}
                                        <button
                                          type="button"
                                          onClick={() => onRevertOriginalName(dayIdx, exIdx)}
                                          className="secondary-btn"
                                          style={{
                                            padding: '2px 8px',
                                            fontSize: '10.5px',
                                            borderRadius: '999px',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            borderColor: 'rgba(245, 158, 11, 0.35)',
                                            color: '#f59e0b',
                                          }}
                                          title={isEn ? 'Keep original name from your file' : 'إرجاع الاسم الأصلي كما في ملفك'}
                                        >
                                          <RotateCcw size={10} />
                                          <span>{isEn ? 'Keep Original' : 'إبقاء الأصلي'}</span>
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })()}

                              {/* Inline 1-Tap Library Suggestion Chips for unmatched / review rows */}
                              {!isMatched && inlineChips.length > 0 && (
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    flexWrap: 'wrap',
                                    paddingTop: '4px',
                                    borderTop: '1px dashed rgba(245, 158, 11, 0.25)',
                                  }}
                                >
                                  <span style={{ fontSize: '10.5px', color: '#f59e0b', fontWeight: 700 }}>
                                    {isEn ? '1-Tap Library Match:' : 'اختر من المكتبة بنقرة:'}
                                  </span>
                                  {inlineChips.map((chip) => (
                                    <button
                                      key={chip.id}
                                      type="button"
                                      onClick={() => onApplyInlineChip(dayIdx, exIdx, chip)}
                                      className="secondary-btn"
                                      style={{
                                        padding: '3px 9px',
                                        fontSize: '11px',
                                        borderRadius: '999px',
                                        borderColor: 'rgba(16, 185, 129, 0.35)',
                                        background: 'rgba(16, 185, 129, 0.08)',
                                        color: 'var(--text-primary)',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                      }}
                                    >
                                      <span style={{ color: '#10b981' }}>⚡</span>
                                      <span>{chip.name}</span>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                        <button
                          type="button"
                          onClick={() => onOpenLibraryPickerForPreview(dayIdx)}
                          className="secondary-btn"
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            fontSize: '12px',
                            justifyContent: 'center',
                            borderColor: 'rgba(16, 185, 129, 0.35)',
                            color: 'var(--primary)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <Library size={14} />
                          <span>{isEn ? '+ Pick from Library (Multi-Select)' : '+ إضافة من المكتبة (اختيار متعدد)'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const updatedDays = [...importPreview.days];
                            if (!updatedDays[dayIdx].exercises) updatedDays[dayIdx].exercises = [];
                            updatedDays[dayIdx].exercises.push({
                              name: '',
                              sets: 3,
                              reps: '10-12',
                              targetMuscle: 'Custom',
                              matchStatus: 'review',
                            });
                            setImportPreview({ ...importPreview, days: updatedDays });
                          }}
                          className="secondary-btn"
                          style={{ padding: '8px 12px', fontSize: '12px', justifyContent: 'center' }}
                        >
                          + {isEn ? 'Empty Row' : 'سطر يدوي'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
              <button onClick={onConfirmImport} disabled={importLoading} className="glow-btn" style={{ flex: 1, justifyContent: 'center' }}>
                {importLoading ? labels.loading : isEn ? 'Save & Activate Plan ⚡' : 'تأكيد وحفظ الجدول ⚡'}
              </button>
              <button onClick={() => setImportPreview(null)} className="secondary-btn" style={{ flex: 1, justifyContent: 'center' }}>
                {isEn ? 'Back / Edit Text' : 'الرجوع لتعديل النص'}
              </button>
            </div>
          </div>
        ) : (
          // STEP 1: Paste Text or Upload File (.docx, .xlsx, .txt, .csv)
          <>
            <div style={{ border: '2px dashed var(--border-color)', borderRadius: '14px', padding: '20px', textAlign: 'center', cursor: 'pointer', position: 'relative', background: 'rgba(255,255,255,0.015)' }}>
              <Upload size={28} color="var(--primary)" style={{ margin: '0 auto 8px' }} />
              <p style={{ fontSize: '13px', fontWeight: 800, margin: '4px 0' }}>
                {fileLoading
                  ? isEn
                    ? 'Reading file & matching with 4,100+ library...'
                    : 'جاري قراءة الملف ومطابقة التمارين مع المكتبة...'
                  : isEn
                    ? 'Upload Word (.docx), Excel (.xlsx), .txt, or .csv'
                    : 'ارفع ملف Word (.docx)، Excel (.xlsx)، نص (.txt) أو CSV'}
              </p>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                {isEn
                  ? 'Automatically extracts tables/text & links exercises to our 4,100+ library'
                  : 'يستخرج الجداول والنصوص تلقائياً ويطابق كل التمارين مع مكتبة +4,100 تمرين'}
              </span>
              <input
                type="file"
                accept=".txt,.csv,.docx,.xlsx"
                onChange={onFileUpload}
                disabled={fileLoading || importLoading}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0, cursor: 'pointer' }}
              />
            </div>

            <div style={{ textAlign: 'center', fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: 700 }}>
              {isEn ? '— OR PASTE TEXT / WORD TABLE DIRECTLY —' : '— أو الصق جدولك مباشرة من وورد أو واتساب —'}
            </div>

            <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
              {isEn
                ? 'Paste in any format (e.g. "Day 1: Push", "Incline DB Press 4x10", "Bench Press | 4 | 10-12 | Chest"). Every exercise is auto-matched with the library.'
                : 'الصق بأي صيغة (مثل "اليوم 1: صدر وتراي" أو "بنش برس بالبار | 4 | 10-12" أو "Incline DB Press 3x12") وسيتم ربط كل تمرين بالمكتبة تلقائياً.'}
            </p>

            <textarea
              className="input-field"
              rows={8}
              style={{ fontFamily: 'monospace', fontSize: '12px', resize: 'vertical' }}
              placeholder={
                isEn
                  ? 'Day 1: Chest & Triceps\nBench Press | 4 | 10-12 | Chest\nIncline DB Press 3x12\nTricep Pushdown 3x12\n\nDay 2: Back & Biceps\nLat Pulldown | 4 | 12 | Back\nBarbell Row 3x10\n\nDay 3: Rest'
                  : 'اليوم 1: صدر وترايسبس\nبنش برس بالبار | 4 | 10-12\nضغط دمبل مائل 3 × 12\nترايسبس بالكيبل 3 × 12\n\nاليوم 2: ظهر وبايسبس\nسحب عالي للظهر | 4 | 12\nتجديف بالبار 3 × 10\n\nاليوم 3: راحة'
              }
              value={importListText}
              onChange={(e) => setImportListText(e.target.value)}
            />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={onImportBulk} disabled={importLoading || fileLoading} className="glow-btn" style={{ flex: 1, justifyContent: 'center' }}>
                {importLoading ? labels.loading : isEn ? 'Parse & Auto-Match Library ⚡' : 'تحليل ومطابقة مع المكتبة ⚡'}
              </button>
              <button onClick={onClose} className="secondary-btn" style={{ flex: 1, justifyContent: 'center' }}>
                {labels.cancel}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
