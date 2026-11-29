import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Database,
  Dumbbell,
  ExternalLink,
  Flame,
  Globe,
  Layers,
  Mail,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';

interface AboutUsProps {
  lang: 'ar' | 'en';
  onBack: () => void;
  onNavigateToWorkout?: () => void;
}

export const AboutUs: React.FC<AboutUsProps> = ({ lang, onBack, onNavigateToWorkout }) => {
  const isEn = lang === 'en';

  const pillars = [
    {
      icon: <Timer size={22} color="var(--primary)" />,
      title: isEn ? 'Distraction-Free Live Gym Player' : 'مشغل تمرين حي بدون تشتيت',
      desc: isEn
        ? 'Log sets with one thumb, use ±2.5kg steppers, built-in Olympic barbell plate calculator, auto rest chimes, and Screen Wake Lock while you train.'
        : 'سجّل جولاتك بيد واحدة مع أزرار تعديل الوزن السريعة، حاسبة أقراص البار الأولمبي، مؤقت راحة صوتي تلقائي، ومنع انطفاء الشاشة أثناء الحصة.',
    },
    {
      icon: <Sparkles size={22} color="var(--secondary)" />,
      title: isEn ? 'Smart AI Workout & Nutrition Engine' : 'محرك التمارين والتغذية بالذكاء الاصطناعي',
      desc: isEn
        ? 'Generates personalized Gym or Home workout splits tailored to your goals, equipment, and injuries, with 1-click exercise swaps and precision macro tracking.'
        : 'يبني جداول تدريبية مخصصة للنادي أو البيت حسب هدفك وأدواتك وإصاباتك، مع تبديل فوري للتمارين وحساب دقيق للسعرات والماكروز.',
    },
    {
      icon: <Database size={22} color="#f59e0b" />,
      title: isEn ? '4,100+ Bilingual Exercise Encyclopedia' : 'موسوعة +4,100 تمرين عربي وإنجليزي',
      desc: isEn
        ? 'Instant fuzzy search across 4,100+ exercises with anatomical SVG muscle guides, technique cues, MuscleWiki breakdowns, and direct YouTube tutorials.'
        : 'بحث فوري ذكي في أكثر من 4,100 تمرين مع رسوم تشريحية واضحة للعضلة المستهدفة، نصائح التكنيك، دليل MuscleWiki، وشروحات فيديو.',
    },
    {
      icon: <Layers size={22} color="#8b5cf6" />,
      title: isEn ? 'Interactive Muscle Anatomy Map' : 'خريطة التشريح العضلي التفاعلية',
      desc: isEn
        ? 'Tap any muscle group (front or back) to explore targeted exercises, biomechanics, and build custom routines with multi-select batch adding.'
        : 'انقر على أي عضلة أمامية أو خلفية لاستكشاف تمارينها المستهدفة، وأضف عدة تمارين لجدولك دفعة واحدة بسهولة.',
    },
    {
      icon: <Flame size={22} color="#ec4899" />,
      title: isEn ? 'Offline-First PWA & Instant Cloud Sync' : 'يعمل أوفلاين (PWA) مع مزامنة سحابية',
      desc: isEn
        ? 'Designed for real gym environments with instant local caching, offline set logging, and seamless Supabase PostgreSQL synchronization across devices.'
        : 'مصمم ليعمل بسلاسة حتى في النوادي ضعيفة الشبكة، مع تحميل فوري وحفظ محلي ومزامنة تلقائية عبر سحابة Supabase.',
    },
    {
      icon: <ShieldCheck size={22} color="#10b981" />,
      title: isEn ? 'OWASP-Hardened Security & Zero Ads' : 'أمان مشدد وخصوصية تامة بدون إعلانات',
      desc: isEn
        ? 'Zero ad trackers, HttpOnly cookie sessions, Row-Level Security (RLS), 1-click JSON export, and full GDPR permanent account deletion.'
        : 'بدون إعلانات أو تتبع، جلسات محمية، عزل كامل لبيانات المستخدمين (RLS)، مع إمكانية تصدير بياناتك أو حذف حسابك نهائياً في أي وقت.',
    },
  ];

  return (
    <div style={{ maxWidth: '940px', margin: '36px auto', padding: '0 20px', color: 'var(--text-primary)' }}>
      <button
        onClick={onBack}
        className="secondary-btn"
        style={{ marginBottom: '20px', display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 16px', fontSize: '13px' }}
      >
        {isEn ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
        <span>{isEn ? 'Back to App' : 'العودة للتطبيق'}</span>
      </button>

      <div
        className="glass-panel animated-fade"
        style={{
          padding: '36px 28px',
          display: 'flex',
          flexDirection: 'column',
          gap: '30px',
          border: '1px solid var(--border-color)',
        }}
      >
        {/* HERO SECTION */}
        <div
          style={{
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
            borderBottom: '1px solid var(--border-color)',
            paddingBottom: '26px',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
              padding: '16px',
              borderRadius: '20px',
              boxShadow: '0 8px 30px var(--primary-glow)',
            }}
          >
            <Dumbbell size={36} color="#060913" strokeWidth={2.5} />
          </div>

          <h1
            style={{
              fontSize: '30px',
              fontWeight: 900,
              margin: 0,
              letterSpacing: '-0.4px',
            }}
          >
            BEAST<span style={{ color: 'var(--primary)' }}>MODE</span> AI
          </h1>

          <p
            style={{
              fontSize: '15px',
              color: 'var(--text-secondary)',
              maxWidth: '640px',
              lineHeight: 1.7,
              margin: 0,
            }}
          >
            {isEn
              ? 'An independent, distraction-free AI fitness and strength training platform built for athletes who want speed, precision, and real results — free, ad-free, and engineered to work seamlessly in the gym.'
              : 'منصة مستقلة للياقة البدنية وكمال الأجسام مدعومة بالذكاء الاصطناعي، صُممت للرياضيين الذين يبحثون عن السرعة والتركيز والنتائج الحقيقية داخل النادي — مجانية، بدون إعلانات، وتعمل حتى بدون إنترنت.'}
          </p>
        </div>

        {/* MISSION & PHILOSOPHY */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
          <div
            className="glass-panel"
            style={{
              padding: '22px',
              background: 'rgba(16, 185, 129, 0.04)',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', fontWeight: 800, fontSize: '15.5px' }}>
              <Target size={19} />
              <span>{isEn ? 'Our Mission' : 'رؤيتنا ورسالتنا'}</span>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
              {isEn
                ? 'Remove the clutter, paywalls, and guesswork from gym apps. Open the app, start your workout in one tap, log real weights accurately, and progress consistently every week.'
                : 'إزالة التشتيت والتعقيد والاشتراكات المبالغ فيها من تطبيقات التمرين. افتح التطبيق، ابدأ تمرينك بضغطة واحدة، سجّل أوزانك الحقيقية بدقة، وتطوّر أسبوعياً بثبات.'}
            </p>
          </div>

          <div
            className="glass-panel"
            style={{
              padding: '22px',
              background: 'rgba(6, 182, 212, 0.04)',
              border: '1px solid rgba(6, 182, 212, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--secondary)', fontWeight: 800, fontSize: '15.5px' }}>
              <Award size={19} />
              <span>{isEn ? 'Built With Sports Science' : 'فلسفتنا التدريبية'}</span>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
              {isEn
                ? 'Progressive overload, proper form, and smart recovery are the foundation of lasting strength. Every metric in BeastMode reflects your actual logged work — never inflated mock numbers.'
                : 'الزيادة التدريجية، الأداء الصحيح، والاستشفاء الذكي هي أساس القوة المستدامة. كل رقم داخل BeastMode يعكس مجهودك الفعلي المسجّل بدقة وشفافية.'}
            </p>
          </div>
        </div>

        {/* 6 PILLARS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h2 style={{ fontSize: '19px', fontWeight: 800, margin: 0, textAlign: isEn ? 'left' : 'right' }}>
            {isEn ? 'What Makes BeastMode Different' : 'ما الذي يميز BeastMode AI'}
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            {pillars.map((pillar, idx) => (
              <div
                key={idx}
                className="glass-panel"
                style={{
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)' }}>
                    {pillar.icon}
                  </div>
                  <h3 style={{ fontSize: '14.5px', fontWeight: 800, margin: 0 }}>{pillar.title}</h3>
                </div>
                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.65, margin: 0 }}>
                  {pillar.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* CONTACT & INQUIRIES CARD */}
        <div
          className="glass-panel"
          style={{
            padding: '24px',
            borderRadius: '16px',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            background: 'rgba(16, 185, 129, 0.04)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <h3 style={{ fontSize: '16.5px', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Mail size={18} color="var(--primary)" />
              <span>{isEn ? 'Contact & Inquiries' : 'للتواصل والاستفسارات'}</span>
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
              {isEn
                ? 'Have a question, feature suggestion, or partnership inquiry? Reach out directly via email.'
                : 'لديك استفسار، اقتراح ميزة جديدة، أو ملاحظة فنية؟ يسعدنا تواصلك المباشر عبر البريد الإلكتروني.'}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <a
              href="mailto:m@mkhateeb.com"
              className="glow-btn"
              style={{
                padding: '10px 18px',
                fontSize: '13.5px',
                fontWeight: 800,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                borderRadius: '11px',
              }}
            >
              <Mail size={15} />
              <span>m@mkhateeb.com</span>
            </a>

            <a
              href="https://fit.mkhateeb.com"
              target="_blank"
              rel="noopener noreferrer"
              className="secondary-btn"
              style={{
                padding: '10px 16px',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                borderRadius: '11px',
              }}
            >
              <Globe size={14} />
              <span>fit.mkhateeb.com</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>

        {/* CTA */}
        {onNavigateToWorkout && (
          <div
            style={{
              textAlign: 'center',
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid var(--border-color)',
              borderRadius: '16px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <h3 style={{ fontSize: '17px', fontWeight: 800, margin: 0 }}>
              {isEn ? 'Ready to Start Training?' : 'جاهز لبدء تمرينك الآن؟'}
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
              {isEn
                ? 'Jump straight into your workout plan and log your next session in seconds.'
                : 'انتقل مباشرة لخطتك الرياضية وابدأ تسجيل حصتك القادمة في ثوانٍ.'}
            </p>
            <button
              onClick={onNavigateToWorkout}
              className="glow-btn"
              style={{ padding: '11px 26px', fontSize: '14px' }}
            >
              {isEn ? 'Go to My Workout Plan 🗓️' : 'الانتقال إلى خطتي الرياضية 🗓️'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
