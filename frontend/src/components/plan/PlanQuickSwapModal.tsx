import React from 'react';
import { ExerciseImage } from '../ExerciseImage';

interface PlanQuickSwapModalProps {
  lang: 'ar' | 'en';
  swapMode: 'ai' | 'manual';
  setSwapMode: (mode: 'ai' | 'manual') => void;
  aiSwapReason: string;
  setAiSwapReason: (reason: string) => void;
  aiSwapLoading: boolean;
  onAISwapSubmit: (e: React.FormEvent) => void;
  swapSearchQuery: string;
  setSwapSearchQuery: (q: string) => void;
  alternativesLoading: boolean;
  filteredSwapOptions: any[];
  onSwapExercise: (alt: any) => void;
  onClose: () => void;
  cancelLabel: string;
}

export const PlanQuickSwapModal: React.FC<PlanQuickSwapModalProps> = ({
  lang,
  swapMode,
  setSwapMode,
  aiSwapReason,
  setAiSwapReason,
  aiSwapLoading,
  onAISwapSubmit,
  swapSearchQuery,
  setSwapSearchQuery,
  alternativesLoading,
  filteredSwapOptions,
  onSwapExercise,
  onClose,
  cancelLabel,
}) => {
  return (
    <div
      style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(5, 7, 16, 0.9)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
      onClick={onClose}
    >
      <div
        className="glass-panel animated-fade"
        style={{ width: '100%', maxWidth: '520px', padding: '24px', border: '1px solid var(--primary)', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '15px' }}>
          {lang === 'en' ? 'Select Alternative Exercise' : 'اختر التمرين البديل المناسب'}
        </h3>

        {/* Swap Mode Switcher */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '15px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
          <button
            type="button"
            onClick={() => setSwapMode('ai')}
            className={swapMode === 'ai' ? 'glow-btn' : 'secondary-btn'}
            style={{ flex: 1, padding: '8px', fontSize: '12px', borderRadius: '8px', justifyContent: 'center' }}
          >
            ⚡ {lang === 'en' ? 'AI Smart Swap' : 'تبديل ذكي بالذكاء الاصطناعي'}
          </button>
          <button
            type="button"
            onClick={() => setSwapMode('manual')}
            className={swapMode === 'manual' ? 'glow-btn' : 'secondary-btn'}
            style={{ flex: 1, padding: '8px', fontSize: '12px', borderRadius: '8px', justifyContent: 'center' }}
          >
            🔍 {lang === 'en' ? 'Manual Selection' : 'اختيار يدوي'}
          </button>
        </div>

        {swapMode === 'ai' ? (
          <form onSubmit={onAISwapSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '12px', fontWeight: '700' }}>
                {lang === 'en' ? 'Why do you want to swap this exercise?' : 'ما هو سبب رغبتك في استبدال هذا التمرين؟'}
              </label>
              <textarea
                rows={4}
                value={aiSwapReason}
                onChange={(e) => setAiSwapReason(e.target.value)}
                placeholder={lang === 'en' ? "E.g., I don't have a barbell, this hurts my lower back, make it easier..." : 'مثال: لا أملك بار حديد، هذا التمرين يؤلم أسفل ظهري، أريد خياراً أسهل...'}
                className="input-field"
                style={{ fontSize: '13px', resize: 'vertical' }}
                required
              />
            </div>

            {aiSwapLoading && (
              <div style={{ textAlign: 'center', padding: '10px', fontSize: '13px', color: 'var(--primary)' }}>
                <span>🔄 {lang === 'en' ? 'AI is finding the perfect alternative...' : 'جاري البحث عن البديل الأنسب بالذكاء الاصطناعي...'}</span>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
              <button type="submit" disabled={aiSwapLoading} className="glow-btn" style={{ flex: 1, justifyContent: 'center' }}>
                {aiSwapLoading ? (lang === 'en' ? 'Swapping...' : 'جاري التبديل...') : (lang === 'en' ? 'Swap Exercise' : 'استبدل التمرين ⚡')}
              </button>
              <button type="button" onClick={onClose} className="secondary-btn" style={{ flex: 1, justifyContent: 'center' }}>
                {cancelLabel}
              </button>
            </div>
          </form>
        ) : (
          <>
            <input
              type="text"
              placeholder={lang === 'en' ? 'Search other exercises...' : 'ابحث عن تمارين أخرى...'}
              value={swapSearchQuery}
              onChange={(e) => setSwapSearchQuery(e.target.value)}
              className="input-field"
              style={{ marginBottom: '15px', fontSize: '13px', padding: '10px' }}
            />

            {alternativesLoading && !swapSearchQuery ? (
              <div style={{ textAlign: 'center', padding: '30px' }}>
                {lang === 'en' ? 'Searching alternatives...' : 'جاري البحث عن بدائل رياضية...'}
              </div>
            ) : (
              <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '10px', paddingRight: '5px' }}>
                {filteredSwapOptions.map((alt) => (
                  <div
                    key={alt.id}
                    onClick={() => onSwapExercise(alt)}
                    className="glass-panel"
                    style={{
                      padding: '12px',
                      cursor: 'pointer',
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'center',
                      border: '1px solid var(--border-color)',
                      transition: 'border-color 0.2s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--primary)')}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
                  >
                    <div style={{ width: '45px', height: '45px', borderRadius: '6px', overflow: 'hidden', background: '#0e111a', flexShrink: 0 }}>
                      <ExerciseImage src={alt.image_url} alt={alt.name_en} muscle={alt.muscle_en || alt.muscle_ar} />
                    </div>
                    <div>
                      <h4 style={{ fontSize: '13px', fontWeight: '700', margin: 0 }}>{lang === 'en' ? alt.name_en : alt.name_ar}</h4>
                      <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>🏋️‍♂️ {lang === 'en' ? alt.equipment_en : alt.equipment_ar}</span>
                    </div>
                  </div>
                ))}

                {filteredSwapOptions.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    {lang === 'en' ? 'No exercises found.' : 'لم نجد تمارين مطابقة في قاعدة البيانات.'}
                  </div>
                )}
              </div>
            )}

            <button onClick={onClose} className="secondary-btn" style={{ width: '100%', marginTop: '15px', justifyContent: 'center' }}>
              {cancelLabel}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
