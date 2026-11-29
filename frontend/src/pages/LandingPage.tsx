import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Dumbbell,
  Globe,
  Mail,
  ShieldCheck,
  Sparkles,
  Timer,
  WifiOff,
  Zap,
} from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle';
import { toast } from '../utils/toast';

interface LandingPageProps {
  lang: 'ar' | 'en';
  onGetStarted: () => void;
  onLogin: () => void;
  onLanguageChange: (lang: 'ar' | 'en') => void;
  onNavigateToLegal: (page: 'privacy' | 'terms' | 'about') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  lang,
  onGetStarted,
  onLogin,
  onLanguageChange,
  onNavigateToLegal,
}) => {
  const isEn = lang === 'en';
  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallPromptEvent(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!installPromptEvent) {
      toast.show(
        isEn
          ? 'Tap your browser menu (⋮ or Share) → "Add to Home Screen"'
          : 'اضغط على قائمة المتصفح (⋮ أو زر المشاركة) ← "إضافة إلى الشاشة الرئيسية"'
      );
      return;
    }
    installPromptEvent.prompt();
    const { outcome } = await installPromptEvent.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    setInstallPromptEvent(null);
  };

  const highlights = [
    {
      icon: <Timer size={20} color="var(--primary)" />,
      title: isEn ? 'Distraction-Free Live Player' : 'مشغل تمرين حي بدون تشتيت',
      desc: isEn
        ? 'One-thumb set logging, auto rest timer, barbell plate calculator, and Screen Wake Lock.'
        : 'تسجيل الجولات بيد واحدة، مؤقت راحة تلقائي، حاسبة أقراص البار الأولمبي، ومنع انطفاء الشاشة.',
    },
    {
      icon: <Sparkles size={20} color="var(--secondary)" />,
      title: isEn ? 'Smart AI Workout Plans' : 'جداول ذكية بالذكاء الاصطناعي',
      desc: isEn
        ? 'Tailored for gym or home with 1-click exercise swaps and automatic progressive overload.'
        : 'مصممة للنادي أو البيت مع تبديل فوري للتمارين واقتراحات زيادة الأوزان التدريجية.',
    },
    {
      icon: <Dumbbell size={20} color="#f59e0b" />,
      title: isEn ? '4,100+ Exercises & Muscle Map' : '+4,100 تمرين وخريطة عضلات',
      desc: isEn
        ? 'Instant bilingual search, interactive anatomy map, technique cues, and video guides.'
        : 'بحث فوري عربي وإنجليزي، خريطة تشريح تفاعلية، وشرح الأداء الصحيح مع روابط الفيديو.',
    },
    {
      icon: <ShieldCheck size={20} color="#10b981" />,
      title: isEn ? 'Offline PWA & Zero Ads' : 'يعمل أوفلاين وبدون إعلانات',
      desc: isEn
        ? 'Instant loading even inside gym basements with cloud sync and strict privacy.'
        : 'سرعة فائقة حتى بدون إنترنت داخل النادي مع مزامنة سحابية آمنة وخصوصية تامة.',
    },
  ];

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: 'var(--bg-main)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Clean Minimal Navbar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          background: 'rgba(9, 12, 22, 0.72)',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div
          style={{
            maxWidth: '1040px',
            margin: '0 auto',
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '11px',
                background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 18px var(--primary-glow)',
              }}
            >
              <Dumbbell size={19} color="#060913" strokeWidth={2.5} />
            </div>
            <span style={{ fontSize: '17px', fontWeight: 900, letterSpacing: '-0.3px' }}>
              BEAST<span style={{ color: 'var(--primary)' }}>MODE</span>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => onLanguageChange(isEn ? 'ar' : 'en')}
              className="secondary-btn"
              style={{
                padding: '7px 11px',
                fontSize: '12px',
                borderRadius: '10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
              aria-label={isEn ? 'Switch to Arabic' : 'التبديل إلى الإنجليزية'}
            >
              <Globe size={14} />
              <span>{isEn ? 'العربية' : 'EN'}</span>
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="secondary-btn"
              style={{
                padding: '7px 14px',
                fontSize: '12.5px',
                fontWeight: 700,
                borderRadius: '10px',
                borderColor: 'var(--primary)',
                color: 'var(--primary)',
              }}
            >
              {isEn ? 'Sign In' : 'دخول'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content: Focused Hero + Compact 4-Card Highlights */}
      <main
        style={{
          flex: 1,
          width: '100%',
          maxWidth: '960px',
          margin: '0 auto',
          padding: '48px 20px 36px',
          display: 'flex',
          flexDirection: 'column',
          gap: '42px',
        }}
      >
        {/* Hero */}
        <section
          className="animated-fade"
          style={{
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '18px',
            maxWidth: '680px',
            margin: '0 auto',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 13px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 800,
              color: 'var(--primary)',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.28)',
            }}
          >
            <Zap size={13} />
            <span>{isEn ? 'AI Fitness & Gym Companion' : 'مساعدك الذكي للتمرين والجيم'}</span>
          </span>

          <h1
            style={{
              fontSize: 'clamp(30px, 5.5vw, 50px)',
              fontWeight: 900,
              lineHeight: 1.18,
              margin: 0,
              letterSpacing: '-0.6px',
            }}
          >
            {isEn ? (
              <>
                Train Smarter.{' '}
                <span style={{ color: 'var(--primary)' }}>Zero Distraction.</span>
              </>
            ) : (
              <>
                ابدأ تمرينك بذكاء..{' '}
                <span style={{ color: 'var(--primary)' }}>وبدون تشتيت.</span>
              </>
            )}
          </h1>

          <p
            style={{
              fontSize: '15.5px',
              color: 'var(--text-secondary)',
              lineHeight: 1.7,
              margin: 0,
              maxWidth: '580px',
            }}
          >
            {isEn
              ? 'Personalized AI workout plans, a one-thumb live gym player, barbell plate calculator, and 4,100+ exercises — fast, free, and ready offline.'
              : 'جداول تمارين بالذكاء الاصطناعي، مشغل تمرين حي بيد واحدة، حاسبة أوزان البار، ومكتبة +4,100 تمرين — سريع، مجاني، ويعمل بدون إنترنت.'}
          </p>

          {/* Primary Action Buttons */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '12px',
              marginTop: '6px',
              width: '100%',
            }}
          >
            <button
              type="button"
              onClick={onGetStarted}
              className="glow-btn"
              style={{
                padding: '13px 26px',
                fontSize: '15px',
                fontWeight: 900,
                borderRadius: '14px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span>{isEn ? 'Start Training Free' : 'ابدأ التمرين الآن مجاناً'}</span>
              {isEn ? <ArrowRight size={17} /> : <ArrowLeft size={17} />}
            </button>

            <button
              type="button"
              onClick={onLogin}
              className="secondary-btn"
              style={{
                padding: '13px 22px',
                fontSize: '14.5px',
                fontWeight: 700,
                borderRadius: '14px',
              }}
            >
              {isEn ? 'I Already Have an Account' : 'لدي حساب بالفعل'}
            </button>

            {!isInstalled && installPromptEvent && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="secondary-btn"
                style={{
                  padding: '13px 16px',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  borderRadius: '14px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Download size={15} />
                <span>{isEn ? 'Install App' : 'تثبيت التطبيق'}</span>
              </button>
            )}
          </div>

          {/* Subtle Trust Strip */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '16px',
              marginTop: '8px',
              fontSize: '12.5px',
              color: 'var(--text-secondary)',
            }}
          >
            <span>🏋️ {isEn ? '4,100+ Exercises' : '+4,100 تمرين'}</span>
            <span>•</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <WifiOff size={13} />
              {isEn ? 'Offline PWA Ready' : 'يعمل بدون إنترنت'}
            </span>
            <span>•</span>
            <span>🛡️ {isEn ? '100% Free & Ad-Free' : 'مجاني بالكامل بدون إعلانات'}</span>
          </div>
        </section>

        {/* Compact 4-Card Feature Grid */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '14px',
          }}
        >
          {highlights.map((item, idx) => (
            <div
              key={idx}
              className="glass-panel"
              style={{
                padding: '20px',
                borderRadius: '16px',
                border: '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {item.icon}
              </div>
              <h2 style={{ fontSize: '15px', fontWeight: 800, margin: 0 }}>{item.title}</h2>
              <p
                style={{
                  fontSize: '12.5px',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.65,
                  margin: 0,
                }}
              >
                {item.desc}
              </p>
            </div>
          ))}
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer
        style={{
          borderTop: '1px solid var(--border-color)',
          padding: '18px 20px',
          background: 'rgba(255, 255, 255, 0.015)',
        }}
      >
        <div
          style={{
            maxWidth: '960px',
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            fontSize: '12.5px',
            color: 'var(--text-secondary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => onNavigateToLegal('about')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                padding: 0,
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              {isEn ? 'About Us' : 'من نحن'}
            </button>
            <button
              type="button"
              onClick={() => onNavigateToLegal('privacy')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                padding: 0,
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              {isEn ? 'Privacy Policy' : 'سياسة الخصوصية'}
            </button>
            <button
              type="button"
              onClick={() => onNavigateToLegal('terms')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                padding: 0,
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              {isEn ? 'Terms' : 'شروط الاستخدام'}
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <a
              href="mailto:m@mkhateeb.com"
              style={{
                color: 'var(--primary)',
                textDecoration: 'none',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Mail size={13} />
              <span>m@mkhateeb.com</span>
            </a>
            <span style={{ opacity: 0.6 }}>•</span>
            <span>fit.mkhateeb.com</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
