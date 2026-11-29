import React from 'react';
import {
  ChevronDown,
  Crown,
  Download,
  History,
  Layers,
  Plus,
  Printer,
  RefreshCw,
  Share2,
  Sparkles,
  Upload,
} from 'lucide-react';
import { exportWorkoutPlanToCSV } from '../../utils/exportUtils';

interface PlanToolsHeaderProps {
  lang: 'ar' | 'en';
  activePlan: any;
  historyCount: number;
  showToolsDrawer: boolean;
  setShowToolsDrawer: (v: boolean) => void;
  onStartTodayWorkout: (day: any) => void;
  onOpenManualBuilder: () => void;
  onOpenPresetPlans: () => void;
  onOpenMultiPlan: () => void;
  onRegeneratePlan: () => void;
  onUpgradePlan: () => void;
  onOpenImport: () => void;
  onOpenHistory: () => void;
  onShareWhatsApp: () => void;
  onPrintPlan: () => void;
  labels: {
    importBtn: string;
    historyBtn: string;
  };
}

export const PlanToolsHeader: React.FC<PlanToolsHeaderProps> = ({
  lang,
  activePlan,
  historyCount,
  showToolsDrawer,
  setShowToolsDrawer,
  onStartTodayWorkout,
  onOpenManualBuilder,
  onOpenPresetPlans,
  onOpenMultiPlan,
  onRegeneratePlan,
  onUpgradePlan,
  onOpenImport,
  onOpenHistory,
  onShareWhatsApp,
  onPrintPlan,
  labels,
}) => {
  const hasTrainableDay = Boolean(
    activePlan?.dayWorkouts &&
      activePlan.dayWorkouts.some((dw: any) => !dw.isRestDay && dw.exercises?.length > 0)
  );

  return (
    <div
      className="glass-panel"
      style={{
        padding: '24px',
        marginBottom: '24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '15px',
      }}
    >
      <div>
        <h1 style={{ fontSize: '22px', fontWeight: '800' }}>
          {lang === 'en' ? 'My Weekly Workout Plan 🗓️' : 'خطة تمارين الأسبوع 🗓️'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
          {activePlan
            ? activePlan.title
            : lang === 'en'
              ? 'No active workout routine'
              : 'لا يوجد برنامج رياضي نشط'}
        </p>
      </div>

      {/* Clean Segmented Quick Tools */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'flex-end', width: '100%' }}>
        {/* Main Action Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          {hasTrainableDay && (
            <button
              onClick={() => {
                const todayDay = activePlan.dayWorkouts.find(
                  (dw: any) => !dw.isRestDay && dw.exercises?.length > 0
                );
                if (todayDay) onStartTodayWorkout(todayDay);
              }}
              className="glow-btn"
              style={{
                padding: '8px 16px',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 'bold',
              }}
            >
              <span>⚡</span>
              <span>{lang === 'en' ? "Start Today's Workout ▶️" : 'بدء تمرين اليوم ▶️'}</span>
            </button>
          )}

          <button
            onClick={onOpenManualBuilder}
            className={hasTrainableDay ? 'secondary-btn' : 'glow-btn'}
            style={{
              padding: '8px 16px',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 'bold',
            }}
          >
            <Plus size={15} />
            <span>{lang === 'en' ? 'Custom Plan Architect ✍️' : 'تصميم جدول يدوي ✍️'}</span>
          </button>

          <button
            onClick={onOpenPresetPlans}
            className="secondary-btn"
            style={{
              padding: '8px 14px',
              fontSize: '12.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 'bold',
              borderColor: 'rgba(245, 158, 11, 0.4)',
              color: '#f59e0b',
            }}
          >
            <Crown size={15} color="#f59e0b" />
            <span>{lang === 'en' ? 'Pro Plans 👑' : 'الخطط الجاهزة 👑'}</span>
          </button>

          <button
            onClick={() => setShowToolsDrawer(!showToolsDrawer)}
            className="secondary-btn"
            style={{
              padding: '8px 14px',
              fontSize: '12.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 'bold',
              borderColor: showToolsDrawer ? 'var(--primary)' : 'var(--border-color)',
              background: showToolsDrawer ? 'rgba(0, 210, 255, 0.1)' : 'transparent',
              color: showToolsDrawer ? 'var(--primary)' : 'var(--text-primary)',
            }}
          >
            <Layers size={15} color="var(--secondary)" />
            <span>{lang === 'en' ? 'Tools & Management ⚙️' : 'أدوات وإدارة الجداول ⚙️'}</span>
            <ChevronDown
              size={14}
              style={{
                transform: showToolsDrawer ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s',
              }}
            />
          </button>
        </div>

        {/* Collapsible Unified Tools Drawer */}
        {showToolsDrawer && (
          <div
            className="glass-panel plan-tools-toolbar animated-fade"
            style={{
              width: '100%',
              padding: '14px 18px',
              borderRadius: '14px',
              border: '1px solid var(--border-color)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: '8px',
              boxShadow: 'var(--glass-shadow)',
            }}
          >
            <button
              onClick={onOpenMultiPlan}
              className="secondary-btn"
              style={{ padding: '8px 10px', fontSize: '12px', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Layers size={13} color="var(--secondary)" />
              <span>{lang === 'en' ? `My Plans (${historyCount || 1})` : `إدارة جداولي (${historyCount || 1})`}</span>
            </button>

            <button
              onClick={onRegeneratePlan}
              className="secondary-btn"
              style={{ padding: '8px 10px', fontSize: '12px', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <RefreshCw size={13} />
              <span>{lang === 'en' ? 'Regenerate' : 'إعادة توليد ⚡'}</span>
            </button>

            <button
              onClick={onUpgradePlan}
              className="secondary-btn"
              style={{ padding: '8px 10px', fontSize: '12px', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Sparkles size={13} color="#f59e0b" />
              <span>{lang === 'en' ? 'AI Upgrade' : 'ترقية AI ✨'}</span>
            </button>

            <button
              onClick={onOpenImport}
              className="secondary-btn"
              style={{ padding: '8px 10px', fontSize: '12px', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Upload size={13} />
              <span>{labels.importBtn}</span>
            </button>

            <button
              onClick={onOpenHistory}
              className="secondary-btn"
              style={{ padding: '8px 10px', fontSize: '12px', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <History size={13} />
              <span>{labels.historyBtn}</span>
            </button>

            {activePlan && (
              <>
                <button
                  onClick={() => exportWorkoutPlanToCSV(activePlan, lang)}
                  className="secondary-btn"
                  style={{ padding: '8px 10px', fontSize: '12px', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Download size={13} />
                  <span>CSV 📊</span>
                </button>

                <button
                  onClick={onShareWhatsApp}
                  className="secondary-btn"
                  style={{ padding: '8px 10px', fontSize: '12px', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '6px', color: '#25D366', borderColor: 'rgba(37, 211, 102, 0.3)' }}
                >
                  <Share2 size={13} />
                  <span>WhatsApp 📲</span>
                </button>

                <button
                  onClick={onPrintPlan}
                  className="secondary-btn"
                  style={{ padding: '8px 10px', fontSize: '12px', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Printer size={13} />
                  <span>{lang === 'en' ? 'Print' : 'طباعة 🖨️'}</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
