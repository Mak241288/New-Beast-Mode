import React from 'react';
import { Sparkles, Trash2, Upload } from 'lucide-react';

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
  onConfirmImport,
  onFileUpload,
  importListText,
  setImportListText,
  onImportBulk,
  onClose,
  labels,
}) => {
  return (
    <div
      style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(5, 7, 16, 0.9)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
      onClick={() => { if (!importLoading) onClose(); }}
    >
      <div
        className="glass-panel animated-fade"
        style={{ width: '100%', maxWidth: importPreview ? '680px' : '500px', padding: '24px', border: '1px solid var(--primary)', display: 'flex', flexDirection: 'column', gap: '15px', maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ fontSize: '18px', fontWeight: '800' }}>
          {importPreview
            ? (lang === 'en' ? 'Review & Edit Structured Workout Plan' : 'مراجعة وتعديل الجدول قبل الحفظ')
            : labels.importBtn}
        </h3>

        {importPreview ? (
          // STEP 2: Preview & Edit structured plan before saving
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', overflowY: 'auto', flex: 1, paddingRight: '5px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <label style={{ fontSize: '12px', fontWeight: '700' }}>
                {lang === 'en' ? 'Workout Plan Title' : 'مسمى خطة التمارين'}
              </label>
              <input
                type="text"
                className="input-field"
                value={importPreview.title}
                onChange={(e) => setImportPreview({ ...importPreview, title: e.target.value })}
              />
            </div>

            {/* Auto fill remaining days checkbox */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 0' }}>
              <input
                type="checkbox"
                id="toggle-fill-rest-days"
                checked={fillRestDays}
                onChange={(e) => onToggleFillRestDays(e.target.checked)}
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <label htmlFor="toggle-fill-rest-days" style={{ fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                {lang === 'en' ? 'Fill remaining week days as rest days automatically' : 'إكمال باقي أيام الأسبوع كأيام راحة تلقائياً'}
              </label>
            </div>

            {/* Horizontal tabs for preview days */}
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', borderBottom: '1px solid var(--border-color)' }}>
              {importPreview.days.map((day: any, dayIdx: number) => {
                const isActive = day.dayIndex === previewDayIndex;
                return (
                  <button
                    key={dayIdx}
                    type="button"
                    onClick={() => setPreviewDayIndex(day.dayIndex)}
                    className={isActive ? 'glow-btn' : 'secondary-btn'}
                    style={{ padding: '6px 12px', fontSize: '12px', minWidth: '100px', justifyContent: 'center', borderRadius: '8px' }}
                  >
                    {lang === 'en' ? `Day ${day.dayIndex} (${getDayName(day.dayIndex)})` : `اليوم ${day.dayIndex} (${getDayName(day.dayIndex)})`}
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
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
                      <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        {lang === 'en' ? 'Day Title' : 'عنوان اليوم'}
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
                      <label htmlFor={`preview-rest-${dayIdx}`} style={{ fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                        {lang === 'en' ? 'Rest Day' : 'يوم راحة'}
                      </label>
                    </div>
                  </div>

                  {day.isRestDay ? (
                    <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                      🧘‍♂️ {lang === 'en' ? 'Rest Day (No exercises)' : 'يوم راحة (بدون تمارين)'}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div className="table-scroll-container">
                        <div style={{ minWidth: '560px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <label style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                            {lang === 'en' ? 'Exercises' : 'التمارين'}
                          </label>
                          {(day.exercises || []).map((ex: any, exIdx: number) => (
                            <div key={exIdx} style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr 1.2fr 1.5fr auto auto', gap: '8px', alignItems: 'center', background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', position: 'relative' }}>
                              <div style={{ position: 'relative' }}>
                                <input
                                  type="text"
                                  value={ex.name}
                                  onChange={(e) => handleNameChange(e.target.value, 'preview', dayIdx, exIdx)}
                                  onBlur={() => setTimeout(() => setPreviewSuggestions(null), 200)}
                                  placeholder={lang === 'en' ? 'Exercise Name' : 'اسم التمرين'}
                                  className="input-field"
                                  style={{ fontSize: '12px', padding: '6px', width: '100%' }}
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
                                        {lang === 'en' ? (item.name_en || item.name_ar) : (item.name_ar || item.name_en)}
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
                              <button
                                type="button"
                                onClick={() => handleSmartFillPreviewEx(dayIdx, exIdx)}
                                className="secondary-btn"
                                title={lang === 'en' ? 'Smart Match' : 'مطابقة ذكية'}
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
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const updatedDays = [...importPreview.days];
                          if (!updatedDays[dayIdx].exercises) updatedDays[dayIdx].exercises = [];
                          updatedDays[dayIdx].exercises.push({
                            name: '',
                            sets: 3,
                            reps: '10 reps',
                            targetMuscle: 'Custom',
                          });
                          setImportPreview({ ...importPreview, days: updatedDays });
                        }}
                        className="secondary-btn"
                        style={{ padding: '6px 12px', fontSize: '12px', justifyContent: 'center', marginTop: '5px' }}
                      >
                        + {lang === 'en' ? 'Add Exercise' : 'إضافة تمرين'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
              <button onClick={onConfirmImport} disabled={importLoading} className="glow-btn" style={{ flex: 1, justifyContent: 'center' }}>
                {importLoading ? labels.loading : (lang === 'en' ? 'Save & Activate Plan' : 'تأكيد وحفظ الجدول ⚡')}
              </button>
              <button onClick={() => setImportPreview(null)} className="secondary-btn" style={{ flex: 1, justifyContent: 'center' }}>
                {lang === 'en' ? 'Back / Edit Text' : 'الرجوع لتعديل النص'}
              </button>
            </div>
          </div>
        ) : (
          // STEP 1: Paste Text or Upload File
          <>
            {/* File Upload Zone */}
            <div style={{ border: '2px dashed var(--border-color)', borderRadius: '12px', padding: '20px', textAlign: 'center', cursor: 'pointer', position: 'relative', background: 'rgba(255,255,255,0.01)' }}>
              <Upload size={28} color="var(--primary)" style={{ margin: '0 auto 8px' }} />
              <p style={{ fontSize: '12px', fontWeight: '700', margin: '4px 0' }}>
                {fileLoading
                  ? (lang === 'en' ? 'AI reading file...' : 'جاري تحليل وقراءة الملف بالذكاء الاصطناعي...')
                  : (lang === 'en' ? 'Upload .txt, .docx, or .xlsx file' : 'ارفع ملف نصي، وورد، أو إكسل')}
              </p>
              <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                {lang === 'en' ? 'AI will automatically parse and distribute to days' : 'سيقوم الذكاء الاصطناعي بالتحليل والتوزيع التلقائي على الأيام'}
              </span>
              <input
                type="file"
                accept=".txt,.docx,.xlsx"
                onChange={onFileUpload}
                disabled={fileLoading || importLoading}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0, cursor: 'pointer' }}
              />
            </div>

            <div style={{ textAlign: 'center', fontSize: '10px', color: 'var(--text-muted)', fontWeight: 'bold' }}>
              {lang === 'en' ? '— OR PASTE TEXT DIRECTLY —' : '— أو الصق نصوص التمارين مباشرة —'}
            </div>

            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              {lang === 'en'
                ? 'Paste your workout routine in any format. Supports "Day 1:", "Monday", "Exercise | Sets | Reps | Muscle", "Exercise: 3 sets 12 reps", and "Rest":'
                : 'الصق جدولك بأي صيغة (مثل "اليوم 1:" أو "السبت"، وصيغة "اسم التمرين | 4 | 10-12 | صدر" أو "سكوات: 3 جولات 12 تكرار" أو "راحة"): '}
            </p>

            <textarea
              className="input-field"
              rows={9}
              style={{ fontFamily: 'monospace', fontSize: '12px', resize: 'vertical' }}
              placeholder={lang === 'en'
                ? 'Day 1: Chest & Triceps\nBench Press | 4 | 10-12 | Chest\nIncline DB Press: 3 sets of 12 reps\nTricep Dips 3x12\n\nDay 2: Back & Biceps\nLat Pulldown | 4 | 12 | Back\nBarbell Row: 3x10\n\nDay 3: Rest'
                : 'اليوم 1: صدر وترايسبس\nبنش برس بالبار | 4 | 10-12 | صدر\nضغط دمبلز مائل: 3 جولات 12 تكرار\nترايسبس بالكيبل 3 × 12\n\nاليوم 2: ظهر وبايسبس\nسحب عالي للظهر | 4 | 12 | ظهر\nتجديف بالبار: 3 جولات 10 تكرار\n\nاليوم 3: راحة واستشفاء'}
              value={importListText}
              onChange={(e) => setImportListText(e.target.value)}
            />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={onImportBulk} disabled={importLoading || fileLoading} className="glow-btn" style={{ flex: 1, justifyContent: 'center' }}>
                {importLoading ? labels.loading : (lang === 'en' ? 'Parse & Import' : 'تحليل وحفظ الجدول ⚡')}
              </button>
              <button onClick={onClose} className="secondary-btn" style={{ flex: 1, justifyContent: 'center' }}>{labels.cancel}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
