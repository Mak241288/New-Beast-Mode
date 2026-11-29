import React from 'react';

interface AddCustomExerciseModalProps {
  lang: 'ar' | 'en';
  customExForm: any;
  setCustomExForm: (form: any) => void;
  customSuggestions: any[];
  setCustomSuggestions: (list: any[]) => void;
  handleNameChange: (val: string, mode: 'edit' | 'custom' | 'preview', dayIdx?: number, exIdx?: number) => void;
  handleSelectSuggestion: (item: any, mode: 'edit' | 'custom' | 'preview', dayIdx?: number, exIdx?: number) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  labels: {
    sets: string;
    reps: string;
    weight: string;
    perfTip: string;
    save: string;
    cancel: string;
  };
}

export const AddCustomExerciseModal: React.FC<AddCustomExerciseModalProps> = ({
  lang,
  customExForm,
  setCustomExForm,
  customSuggestions,
  setCustomSuggestions,
  handleNameChange,
  handleSelectSuggestion,
  onSubmit,
  onClose,
  labels,
}) => {
  return (
    <div
      style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(5, 7, 16, 0.9)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
      onClick={onClose}
    >
      <form
        onSubmit={onSubmit}
        className="glass-panel animated-fade"
        style={{ width: '100%', maxWidth: '480px', padding: '24px', border: '1px solid var(--primary)', display: 'flex', flexDirection: 'column', gap: '15px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ fontSize: '18px', fontWeight: '800' }}>{lang === 'en' ? 'Add Custom Exercise' : 'إضافة تمرين يدوي جديد'}</h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', position: 'relative' }}>
          <label>{lang === 'en' ? 'Exercise Name' : 'اسم التمرين'}</label>
          <input
            type="text"
            placeholder={lang === 'en' ? 'E.g., Dumbbell Hammer Curl' : 'مثال: تبادل بايسبس بالدمبلز'}
            value={customExForm.name}
            onChange={(e) => handleNameChange(e.target.value, 'custom')}
            onBlur={() => setTimeout(() => setCustomSuggestions([]), 200)}
            className="input-field"
            required
          />
          {customSuggestions.length > 0 && (
            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#0e111a', border: '1px solid var(--border-color)', borderRadius: '8px', zIndex: 1200, maxHeight: '150px', overflowY: 'auto', marginTop: '4px' }}>
              {customSuggestions.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectSuggestion(item, 'custom')}
                  style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '12px' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  {lang === 'en' ? (item.name_en || item.name_ar) : (item.name_ar || item.name_en)}
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label>{lang === 'en' ? 'Target Muscle' : 'العضلة المستهدفة'}</label>
            <input
              type="text"
              placeholder="Biceps, Chest..."
              value={customExForm.targetMuscle}
              onChange={(e) => setCustomExForm({ ...customExForm, targetMuscle: e.target.value })}
              className="input-field"
              required
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label>{lang === 'en' ? 'Category' : 'التصنيف'}</label>
            <select
              value={customExForm.category}
              onChange={(e) => setCustomExForm({ ...customExForm, category: e.target.value })}
              className="input-field"
            >
              <option value="IRON">IRON (جيم)</option>
              <option value="CALISTHENICS">CALISTHENICS (وزن جسم)</option>
              <option value="HIIT">HIIT (كارديو شدة عالية)</option>
              <option value="CARDIO">CARDIO (هوائي)</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label>{labels.sets}</label>
            <input
              type="number"
              value={customExForm.sets}
              onChange={(e) => setCustomExForm({ ...customExForm, sets: e.target.value })}
              className="input-field"
              required
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label>{labels.reps}</label>
            <input
              type="text"
              placeholder="10-12 or Max"
              value={customExForm.reps}
              onChange={(e) => setCustomExForm({ ...customExForm, reps: e.target.value })}
              className="input-field"
              required
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label>{labels.weight}</label>
          <input
            type="text"
            placeholder="Bodyweight, 10kg..."
            value={customExForm.weight}
            onChange={(e) => setCustomExForm({ ...customExForm, weight: e.target.value })}
            className="input-field"
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label>{labels.perfTip}</label>
          <textarea
            value={customExForm.exerciseTips}
            onChange={(e) => setCustomExForm({ ...customExForm, exerciseTips: e.target.value })}
            className="input-field"
            style={{ minHeight: '60px', resize: 'vertical' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
          <button type="submit" className="glow-btn" style={{ flex: 1, justifyContent: 'center' }}>{labels.save}</button>
          <button type="button" onClick={onClose} className="secondary-btn" style={{ flex: 1, justifyContent: 'center' }}>{labels.cancel}</button>
        </div>
      </form>
    </div>
  );
};
