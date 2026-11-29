import { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { api, flushSyncBeforeLogout, registerOfflineSyncListeners, resetCloudStateMemory } from './services/api';
import { confirmAction } from './utils/confirmDialog';
import { mergeActivePlanByTimestamp, mergeProfilesByTimestamp, mergeWeightLogs } from './utils/syncEngine';
import { supabase } from './services/supabase';
import { ThemeToggle } from './components/ThemeToggle';
import { Dumbbell, Calendar, BookOpen, TrendingUp, User, LogOut, Globe } from 'lucide-react';
import { initWorkoutReminderScheduler } from './utils/notifications';
import { cacheStore } from './utils/cacheStore';
import { CloudSyncStatusBadge } from './components/CloudSyncStatusBadge';
import { GlobalWorkoutPlayer } from './components/GlobalWorkoutPlayer';
import { FloatingWorkoutBar } from './components/FloatingWorkoutBar';
import { FloatingSpeedDial } from './components/FloatingSpeedDial';
import { SetPasswordModal } from './components/SetPasswordModal';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';
import { triggerPwaUpdate } from './utils/pwaUpdate';

import './App.css';

// Lazy-loaded Pages with Code Splitting for Ultra-Fast Initial Load
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy').then((m) => ({ default: m.PrivacyPolicy })));
const TermsOfService = lazy(() => import('./pages/TermsOfService').then((m) => ({ default: m.TermsOfService })));
const AboutUs = lazy(() => import('./pages/AboutUs').then((m) => ({ default: m.AboutUs })));
const Onboarding = lazy(() => import('./pages/Onboarding').then((m) => ({ default: m.Onboarding })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const MyPlan = lazy(() => import('./pages/MyPlan').then((m) => ({ default: m.MyPlan })));
const ExerciseLibrary = lazy(() => import('./pages/ExerciseLibrary').then((m) => ({ default: m.ExerciseLibrary })));
const Stats = lazy(() => import('./pages/Stats').then((m) => ({ default: m.Stats })));
const Profile = lazy(() => import('./pages/Profile').then((m) => ({ default: m.Profile })));

const PageLoaderFallback = () => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '16px' }}>
    <div style={{ width: '48px', height: '48px', borderRadius: '50%', border: '3px solid rgba(0, 210, 255, 0.15)', borderTopColor: 'var(--primary)', animation: 'spin 0.8s linear infinite' }} />
    <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 'bold', letterSpacing: '0.5px' }}>
      BEASTMODE ⚡
    </span>
  </div>
);

const getInitialToken = () => {
  try {
    const t = localStorage.getItem('token');
    if (!t || t === 'null' || t === 'undefined' || t.trim() === '') return null;
    return t;
  } catch {
    return null;
  }
};

function App() {
  const initialToken = getInitialToken();
  const [token, setToken] = useState<string | null>(initialToken);
  const [user, setUser] = useState<any>(null);
  const [currentView, setCurrentView] = useState<string>(() => {
    try {
      const hash = (window.location.hash || '').replace('#', '');
      const validViews = ['privacy', 'terms', 'about', 'login', 'dashboard', 'myplan', 'library', 'stats', 'profile', 'onboarding'];
      if (validViews.includes(hash)) {
        return hash;
      }
      const saved = localStorage.getItem('beast_last_view');
      if (saved && validViews.includes(saved)) {
        return saved;
      }
    } catch {
      // fallback
    }
    return initialToken ? 'dashboard' : 'landing';
  });
  const [loading, setLoading] = useState<boolean>(() => !!initialToken);
  const [lang, setLang] = useState<'ar' | 'en'>(() => {
    try {
      return localStorage.getItem('lang') === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean>(false);
  const [showSetPasswordModal, setShowSetPasswordModal] = useState<boolean>(false);
  const [userProfileEmail, setUserProfileEmail] = useState<string>('');
  const [pwaUpdateAvailable, setPwaUpdateAvailable] = useState<boolean>(false);

  // PWA Service Worker Update Listener
  useEffect(() => {
    const handleUpdate = () => setPwaUpdateAvailable(true);
    window.addEventListener('beast_pwa_update_available', handleUpdate);
    return () => window.removeEventListener('beast_pwa_update_available', handleUpdate);
  }, []);

  // Watchdog timer & 401 Unauthorized event listener to guarantee splash screen never hangs
  useEffect(() => {
    const watchdog = setTimeout(() => {
      setLoading((current) => {
        if (current) {
          console.warn('[App] Watchdog safety timer fired: clearing splash screen loading.');
          return false;
        }
        return false;
      });
    }, 2500);

    const handleUnauthorized = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session && !localStorage.getItem('token')) {
          console.warn('[App] 401 Unauthorized with no active session. Navigating to landing/login.');
          setLoading(false);
          handleLogout();
        } else {
          console.warn('[App] 401 received but user session is still active. Keeping user logged in.');
          setLoading(false);
        }
      } catch {
        setLoading(false);
      }
    };

    window.addEventListener('beast_auth_unauthorized', handleUnauthorized);
    return () => {
      clearTimeout(watchdog);
      window.removeEventListener('beast_auth_unauthorized', handleUnauthorized);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLanguageChange = (newLang: 'ar' | 'en') => {
    setLang(newLang);
    try {
      localStorage.setItem('lang', newLang);
    } catch {
      // Ignore
    }
    document.documentElement.dir = newLang === 'ar' ? 'rtl' : 'ltr';
  };

  const navigateTo = (view: string) => {
    setCurrentView(view);
    try {
      localStorage.setItem('beast_last_view', view);
      window.history.pushState({ view }, '', `#${view}`);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    if (!token) return;
    return registerOfflineSyncListeners();
  }, [token]);

  useEffect(() => {
    // 0. Immediately clean OAuth code query parameter to prevent reuse
    if (window.location.search.includes('code=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('code');
      window.history.replaceState({}, document.title, url.pathname + url.hash);
    }

    // Helper: hydrate cloud metadata synchronously on session start without stamping a fake future updatedAt!
    const hydrateFromSessionUser = (sessionUser: any) => {
      if (!sessionUser) return;
      const existingProfile: any = cacheStore.get('user_profile') || {};
      const cleanEmail = sessionUser.email?.trim().toLowerCase() || existingProfile.email || '';
      const cleanName = sessionUser.user_metadata?.full_name || sessionUser.user_metadata?.name || cleanEmail.split('@')[0] || existingProfile.name || 'Beast Athlete';

      let metaProfile: any = null;
      if (sessionUser.user_metadata?.beast_profile) {
        try {
          metaProfile = typeof sessionUser.user_metadata.beast_profile === 'string'
            ? JSON.parse(sessionUser.user_metadata.beast_profile)
            : sessionUser.user_metadata.beast_profile;
        } catch {}
      }

      const baseShell = {
        email: cleanEmail,
        name: cleanName,
        isGoogleLinked: Boolean(sessionUser.app_metadata?.provider === 'google' || existingProfile.isGoogleLinked),
        googleEmail: cleanEmail,
        googleId: sessionUser.id,
        onboardingCompleted: existingProfile.onboardingCompleted ?? true,
      };

      const mergedProfile = {
        ...baseShell,
        ...mergeProfilesByTimestamp(existingProfile, metaProfile),
      };
      cacheStore.set('user_profile', mergedProfile);

      if (sessionUser.user_metadata?.beast_active_plan) {
        try {
          const metaPlan = typeof sessionUser.user_metadata.beast_active_plan === 'string'
            ? JSON.parse(sessionUser.user_metadata.beast_active_plan)
            : sessionUser.user_metadata.beast_active_plan;
          if (metaPlan && typeof metaPlan === 'object') {
            const bestPlan = mergeActivePlanByTimestamp(cacheStore.get<any>('active_plan'), metaPlan);
            if (bestPlan) {
              cacheStore.set('active_plan', bestPlan);
            }
          }
        } catch {}
      }

      if (sessionUser.user_metadata?.beast_weight_logs) {
        try {
          const metaWeights = typeof sessionUser.user_metadata.beast_weight_logs === 'string'
            ? JSON.parse(sessionUser.user_metadata.beast_weight_logs)
            : sessionUser.user_metadata.beast_weight_logs;
          if (Array.isArray(metaWeights) && metaWeights.length > 0) {
            const curStats: any = cacheStore.get('user_stats') || {};
            const mergedWeights = mergeWeightLogs(curStats.weightHistory, metaWeights);
            cacheStore.set('user_stats', {
              ...curStats,
              currentWeight: mergedWeights[0]?.weight ?? curStats.currentWeight,
              weightHistory: mergedWeights,
            });
          }
        } catch {}
      }
    };

    // 1. Check initial active session (handles OAuth redirect callback hash/query & PKCE code)
    const initSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (!error && session?.access_token) {
          setToken(session.access_token);
          setUser(session.user ?? null);
          try {
            localStorage.setItem('token', session.access_token);
          } catch {
            // Ignore
          }

          if (session.user) {
            hydrateFromSessionUser(session.user);

            // Seamlessly migrate guest mode sessions and local custom plans to the user account
            await api.migrateGuestDataToUser(session.user).catch(() => null);
          }

          // Await initial cloud hydration (6s cap; ~200ms on user_cloud_state) BEFORE mounting pages
          await Promise.race([
            api.syncUserDataFromCloud().catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, 6000)),
          ]);

          // Handle password recovery link from Supabase email
          if (window.location.hash.includes('type=recovery')) {
            setShowSetPasswordModal(true);
            if (session?.user?.email) {
              setUserProfileEmail(session.user.email);
            }
            window.history.replaceState({}, document.title, window.location.pathname + '#dashboard');
            setCurrentView('dashboard');
          } else {
            // Clean OAuth access token fragment / PKCE code from URL immediately
            const savedView = localStorage.getItem('beast_last_view') || 'dashboard';
            const targetView = (currentView === 'landing' || currentView === 'login') ? savedView : currentView;
            if (window.location.hash.includes('access_token') || window.location.search.includes('code=')) {
              window.history.replaceState({}, document.title, window.location.pathname);
            }
            setCurrentView(targetView);
          }
        } else {
          setUser(null);
        }
      } catch (err) {
        console.warn('[Supabase Auth Init Error]:', err);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initSession();

    // 2. Listen to Supabase auth state changes (OAuth redirects, tokens, signins)
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event: any, session: any) => {
      setLoading(false);
      setUser(session?.user ?? null);
      if (session?.access_token) {
        setToken(session.access_token);
        try {
          localStorage.setItem('token', session.access_token);
        } catch {
          // Ignore
        }

        if (session.user) {
          hydrateFromSessionUser(session.user);

          // Migrate any local guest plans/workouts to authenticated user
          api.migrateGuestDataToUser(session.user).catch(() => null);
        }

        // Sync cloud data across devices before updating UI
        await Promise.race([
          api.syncUserDataFromCloud().catch(() => {}),
          new Promise((resolve) => setTimeout(resolve, 6000)),
        ]);

        if (event === 'PASSWORD_RECOVERY' || window.location.hash.includes('type=recovery')) {
          setShowSetPasswordModal(true);
          if (session.user?.email) {
            setUserProfileEmail(session.user.email);
          }
          window.history.replaceState({}, document.title, window.location.pathname + '#dashboard');
          setCurrentView('dashboard');
        } else if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
          // Clean OAuth URL fragments and parameters immediately
          if (window.location.hash.includes('access_token') || window.location.search.includes('code=')) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
          setCurrentView((prev) => {
            const validViews = ['dashboard', 'myplan', 'library', 'stats', 'profile', 'privacy', 'terms', 'about', 'onboarding'];
            if (validViews.includes(prev) && prev !== 'landing' && prev !== 'login') {
              return prev;
            }
            const hash = (window.location.hash || '').replace('#', '');
            if (validViews.includes(hash)) {
              return hash;
            }
            const saved = localStorage.getItem('beast_last_view');
            if (saved && validViews.includes(saved)) {
              return saved;
            }
            return 'dashboard';
          });
        }
      } else if (event === 'SIGNED_OUT') {
        // Never wipe local data if user is actively on Guest mode or a valid Backend JWT session
        const activeLocalToken = (() => {
          try {
            return localStorage.getItem('token') || '';
          } catch {
            return '';
          }
        })();
        const isGuestActive =
          activeLocalToken.startsWith('bm_guest_') ||
          (() => {
            try {
              return localStorage.getItem('bm_is_guest') === 'true';
            } catch {
              return false;
            }
          })();
        if (isGuestActive) return;

        setToken(null);
        setUser(null);
        try {
          localStorage.removeItem('token');
          localStorage.removeItem('beast_last_view');
        } catch {
          // Ignore
        }
        cacheStore.clearAll();
        setCurrentView('landing');
      }
    });

    const handlePopState = (event: PopStateEvent) => {
      if (event.state && event.state.view) {
        setCurrentView(event.state.view);
      } else {
        const hash = (window.location.hash || '').replace('#', '');
        const validViews = ['dashboard', 'myplan', 'library', 'stats', 'profile', 'privacy', 'terms', 'about', 'onboarding'];
        if (validViews.includes(hash)) {
          setCurrentView(hash);
        } else {
          const saved = localStorage.getItem('beast_last_view');
          if (saved && validViews.includes(saved)) {
            setCurrentView(saved);
          } else {
            const hasAuth = !!localStorage.getItem('token');
            setCurrentView(hasAuth ? 'dashboard' : 'landing');
          }
        }
      }
    };

    try {
      window.history.replaceState({ view: currentView }, '', `#${currentView}`);
    } catch {
      // Ignore
    }
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      authListener?.subscription?.unsubscribe?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Zero-polling Realtime Cross-Device Cloud Sync
  useEffect(() => {
    if (!token) return;
    const unsubscribe = api.subscribeToRealtimeSync();
    return () => {
      unsubscribe?.();
    };
  }, [token]);

  // Full Cloud Sync on Window Focus / App Resume (with 30s cooldown)
  useEffect(() => {
    if (!token) return;
    let lastResumeSync = Date.now();

    const handleAppResume = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        const now = Date.now();
        if (now - lastResumeSync > 30000) {
          lastResumeSync = now;
          api.syncEverything(false).catch(() => {});
        }
      }
    };

    window.addEventListener('visibilitychange', handleAppResume);
    window.addEventListener('focus', handleAppResume);
    return () => {
      window.removeEventListener('visibilitychange', handleAppResume);
      window.removeEventListener('focus', handleAppResume);
    };
  }, [token]);

  const [initError, setInitError] = useState<string | null>(null);
  const isStatusCheckingRef = useRef(false);

  const checkStatus = async () => {
    if (!token) {
      setLoading(false);
      setInitError(null);
      return;
    }

    if (isStatusCheckingRef.current) return;
    isStatusCheckingRef.current = true;
    
    const hasCachedData = !!cacheStore.get('user_profile') || !!cacheStore.get('active_plan');
    if (!hasCachedData) {
      setLoading(true);
    }
    setInitError(null);

    if (token.startsWith('bm_guest_') || localStorage.getItem('bm_is_guest') === 'true') {
      const guestProfile: any = cacheStore.get('user_profile') || {
        name: lang === 'en' ? 'Guest Athlete' : 'رياضي تجريبي (ضيف)',
        email: 'guest@beastmode.ai',
        isGuest: true,
        onboardingCompleted: true,
      };
      setUser({ id: 'guest', email: 'guest@beastmode.ai', user_metadata: { name: guestProfile.name } });
      setOnboardingCompleted(true);
      setCurrentView((prev) => {
        const validViews = ['dashboard', 'myplan', 'library', 'stats', 'profile', 'privacy', 'terms', 'about'];
        if (validViews.includes(prev)) return prev;
        return 'dashboard';
      });
      isStatusCheckingRef.current = false;
      setLoading(false);
      return;
    }

    try {
      // 1. Validate session with Supabase OR valid Backend JWT (never wipe on refresh for backend JWT / offline!)
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      let hasValidSession = Boolean(!sessionError && session?.access_token);

      if (!hasValidSession) {
        const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
        if (isOffline && cacheStore.get('user_profile')) {
          hasValidSession = true;
        } else if (token && !token.startsWith('bm_google_') && !token.startsWith('bm_guest_')) {
          // Verify whether stored token is a valid Express Backend JWT (e.g., OTP or Google backend login)
          const backendProfile = await api.getProfile(true).catch(() => null);
          const cachedLocalProf: any = cacheStore.get('user_profile');
          if (backendProfile && backendProfile.email && backendProfile.email !== 'athlete@beastmode.ai') {
            hasValidSession = true;
            setUser({ id: backendProfile.id || 'backend_user', email: backendProfile.email, user_metadata: { name: backendProfile.name } });
            await Promise.race([
              api.syncUserDataFromCloud().catch(() => {}),
              new Promise((resolve) => setTimeout(resolve, 3000)),
            ]);
          } else if (cachedLocalProf?.email && cachedLocalProf.email !== 'athlete@beastmode.ai') {
            // Transient network / cold-start glitch on refresh: preserve local profile & session instead of wiping cache!
            hasValidSession = true;
            setUser({ id: cachedLocalProf.id || 'cached_user', email: cachedLocalProf.email, user_metadata: { name: cachedLocalProf.name } });
          }
        }
      }

      if (!hasValidSession) {
        // Truly stale or invalid session — log out cleanly
        await handleLogout();
        return;
      }

      // Fast single-pass profile verification with Supabase
      const profile = await api.getProfile();
      const isCompleted = profile ? !!profile.onboardingCompleted : true;
      setOnboardingCompleted(isCompleted);

      // Initialize background reminder scheduler
      if (profile?.workoutReminder && profile?.reminderTime) {
        initWorkoutReminderScheduler({
          enabled: profile.workoutReminder,
          time: profile.reminderTime,
          lang,
        });
      }

      // Check if user is an existing / old user without a permanent password
      const isPasswordSetupDone = localStorage.getItem('bm_password_setup_done') === 'true';
      const isPromptDismissed = sessionStorage.getItem('bm_password_prompt_dismissed') === 'true';
      const email = profile?.email || localStorage.getItem('bm_remember_email') || session?.user?.email || '';

      if (email) {
        setUserProfileEmail(email);
      }

      if (!isPasswordSetupDone && !isPromptDismissed && profile?.hasPassword === false && email) {
        setTimeout(() => {
          setShowSetPasswordModal(true);
        }, 1500);
      }

      if (!isCompleted) {
        setCurrentView('onboarding');
      } else {
        const validViews = ['dashboard', 'myplan', 'library', 'stats', 'profile', 'privacy', 'terms', 'about'];
        setCurrentView((prev) => {
          if (validViews.includes(prev)) return prev;
          const hash = (window.location.hash || '').replace('#', '');
          if (validViews.includes(hash)) return hash;
          const saved = localStorage.getItem('beast_last_view');
          if (saved && validViews.includes(saved)) return saved;
          return 'dashboard';
        });
      }
    } catch (err: any) {
      console.warn('[App] checkStatus warning:', err);
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      const cachedProfile: any = cacheStore.get('user_profile');

      if (err?.status === 401 && !isOffline && !cachedProfile?.isGuest) {
        await handleLogout();
      } else {
        // Offline resilience: Use local cache without kicking user out
        if (cachedProfile) {
          setOnboardingCompleted(cachedProfile.onboardingCompleted ?? true);
        }
        const validViews = ['dashboard', 'myplan', 'library', 'stats', 'profile', 'privacy', 'terms', 'about'];
        setCurrentView((prev) => {
          if (validViews.includes(prev)) return prev;
          const hash = (window.location.hash || '').replace('#', '');
          if (validViews.includes(hash)) return hash;
          const saved = localStorage.getItem('beast_last_view');
          if (saved && validViews.includes(saved)) return saved;
          return 'dashboard';
        });
      }
    } finally {
      isStatusCheckingRef.current = false;
      setLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleLoginSuccess = (newToken: string) => {
    setToken(newToken);
    setCurrentView('dashboard');
  };

  const handleStartGuestExperience = () => {
    const guestToken = `bm_guest_${Date.now()}`;
    const guestProfile = {
      id: 'guest',
      email: 'guest@beastmode.ai',
      name: lang === 'en' ? 'Guest Athlete' : 'رياضي تجريبي (ضيف)',
      isGuest: true,
      onboardingCompleted: true,
    };
    try {
      localStorage.setItem('token', guestToken);
      localStorage.setItem('bm_is_guest', 'true');
      cacheStore.set('user_profile', guestProfile);
    } catch {
      // Ignore
    }
    setToken(guestToken);
    setCurrentView('dashboard');
  };

  const handleLogout = async () => {
    // Flush & verify any pending profile/plan edits in `user_cloud_state` BEFORE wiping local cache
    let flushRes = { saved: true, hadPending: false };
    try {
      flushRes = await flushSyncBeforeLogout();
    } catch {
      flushRes = { saved: false, hadPending: true };
    }

    // Never silently wipe unverified local edits on explicit logout without warning the user
    if (flushRes.hadPending && !flushRes.saved && token && !token.startsWith('bm_guest_')) {
      const proceed = await confirmAction(
        lang === 'en'
          ? 'Some local edits have not finished syncing to the cloud yet. Log out anyway and discard unsynced changes?'
          : 'بعض تعديلاتك لم تُرفع سحابياً بعد. هل تريد تسجيل الخروج رغم ذلك وفقدان التعديلات غير المرفوعة؟'
      );
      if (!proceed) return;
    }

    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Ignore
    }
    resetCloudStateMemory();
    localStorage.removeItem('token');
    localStorage.removeItem('beast_last_view');
    localStorage.removeItem('beastmode_user_profile');
    cacheStore.clearAll();
    setToken(null);
    try {
      window.history.replaceState({ view: 'landing' }, document.title, window.location.pathname + '#landing');
    } catch {}
    setCurrentView('landing');
  };

  const handleOnboardingComplete = () => {
    checkStatus();
  };

  if (loading) {
    return (
      <div className="flex-center" style={{ minHeight: '100vh', flexDirection: 'column', gap: '15px' }}>
        <div style={{ width: '40px', height: '40px', border: '4px solid var(--border-color)', borderTop: '4px solid var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        <h3 style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
          {lang === 'en' ? 'Loading BeastMode workspace...' : 'جاري تهيئة بيئة تدريب الوحوش...'}
        </h3>
      </div>
    );
  }

  if (initError && token) {
    return (
      <div className="flex-center" style={{ minHeight: '100vh', padding: '20px' }}>
        <div className="glass-panel" style={{ maxWidth: '480px', width: '100%', padding: '30px', textAlign: 'center', borderRadius: '16px' }}>
          <div style={{ fontSize: '40px', marginBottom: '15px' }}>⚡⚠️</div>
          <h3 style={{ marginBottom: '10px', color: 'var(--text-primary)' }}>
            {lang === 'en' ? 'Connection Issue' : 'تعذر الاتصال بالخادم'}
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.6, marginBottom: '20px' }}>
            {initError}
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <button 
              onClick={() => checkStatus()} 
              className="primary-btn" 
              style={{ padding: '10px 24px', fontSize: '14px', borderRadius: '8px' }}
            >
              {lang === 'en' ? 'Retry Connection 🔄' : 'إعادة المحاولة 🔄'}
            </button>
            <button 
              onClick={handleLogout} 
              className="secondary-btn" 
              style={{ padding: '10px 20px', fontSize: '14px', borderRadius: '8px' }}
            >
              {lang === 'en' ? 'Sign Out' : 'تسجيل الخروج'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Unauthenticated Views (Landing, Login, Privacy, Terms, About)
  if (!token) {
    return (
      <Suspense fallback={<PageLoaderFallback />}>
        {currentView === 'about' && (
          <AboutUs lang={lang} onBack={() => navigateTo('landing')} onNavigateToWorkout={() => navigateTo('login')} />
        )}
        {currentView === 'privacy' && (
          <PrivacyPolicy lang={lang} onBack={() => navigateTo('landing')} />
        )}
        {currentView === 'terms' && (
          <TermsOfService lang={lang} onBack={() => navigateTo('landing')} />
        )}
        {currentView === 'login' && (
          <Login lang={lang} onSuccess={handleLoginSuccess} onBack={() => navigateTo('landing')} onNavigateToLegal={(page) => navigateTo(page)} />
        )}
        {currentView !== 'about' && currentView !== 'privacy' && currentView !== 'terms' && currentView !== 'login' && (
          <LandingPage
            lang={lang}
            onGetStarted={handleStartGuestExperience}
            onLogin={() => navigateTo('login')}
            onLanguageChange={handleLanguageChange}
            onNavigateToLegal={(page) => navigateTo(page)}
          />
        )}
      </Suspense>
    );
  }

  // Onboarding Guard
  if (currentView === 'onboarding') {
    return (
      <Suspense fallback={<PageLoaderFallback />}>
        <Onboarding lang={lang} onComplete={handleOnboardingComplete} />
      </Suspense>
    );
  }

  // Authenticated Legal & About Views
  if (currentView === 'about') {
    return (
      <Suspense fallback={<PageLoaderFallback />}>
        <AboutUs lang={lang} onBack={() => navigateTo('profile')} onNavigateToWorkout={() => navigateTo('myplan')} />
      </Suspense>
    );
  }
  if (currentView === 'privacy') {
    return (
      <Suspense fallback={<PageLoaderFallback />}>
        <PrivacyPolicy lang={lang} onBack={() => navigateTo('profile')} />
      </Suspense>
    );
  }
  if (currentView === 'terms') {
    return (
      <Suspense fallback={<PageLoaderFallback />}>
        <TermsOfService lang={lang} onBack={() => navigateTo('profile')} />
      </Suspense>
    );
  }

  // Translation mapping for navigation
  const navTitles: Record<string, { ar: string; en: string }> = {
    dashboard: { ar: 'الرئيسية ⚡', en: 'Dashboard ⚡' },
    myplan: { ar: 'جدولي الرياضي 🗓️', en: 'My Plan 🗓️' },
    library: { ar: 'مكتبة التمارين 📚', en: 'Library 📚' },
    stats: { ar: 'التقدم والتقارير 📊', en: 'Progress 📊' },
    profile: { ar: 'الملف الشخصي 👤', en: 'Profile 👤' },
    logout: { ar: 'تسجيل الخروج', en: 'Sign Out' },
  };

  const menuItems = [
    { id: 'dashboard', icon: <Dumbbell size={18} /> },
    { id: 'myplan', icon: <Calendar size={18} /> },
    { id: 'library', icon: <BookOpen size={18} /> },
    { id: 'stats', icon: <TrendingUp size={18} /> },
    { id: 'profile', icon: <User size={18} /> },
  ];

  return (
    <div className="app-layout">
      {/* DESKTOP SIDEBAR */}
      <aside className="sidebar glass-panel no-print">
        <div>
          <div className="sidebar-logo" onClick={() => navigateTo('dashboard')} style={{ cursor: 'pointer' }}>
            BEASTMODE
          </div>
          <nav className="nav-menu">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                className={`nav-item ${currentView === item.id ? 'active' : ''}`}
              >
                {item.icon}
                <span>{lang === 'en' ? navTitles[item.id].en : navTitles[item.id].ar}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          {/* Cloud Sync & Language Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '8px' }}>
            <CloudSyncStatusBadge lang={lang} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1 }}>
              <Globe size={14} style={{ color: 'var(--text-secondary)' }} />
              <select
                value={lang}
                onChange={(e) => handleLanguageChange(e.target.value as 'ar' | 'en')}
                className="input-field"
                style={{
                  width: '100%',
                  padding: '4px 6px',
                  fontSize: '11px',
                  background: 'transparent',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="ar" style={{ background: 'var(--bg-card)', color: '#fff' }}>العربية (AR)</option>
                <option value="en" style={{ background: 'var(--bg-card)', color: '#fff' }}>English (EN)</option>
              </select>
            </div>
          </div>

          {/* Theme & Sign Out Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '8px' }}>
            <ThemeToggle placement="up" />
            <button
              onClick={handleLogout}
              className="secondary-btn"
              style={{
                flex: 1,
                justifyContent: 'center',
                padding: '8px 10px',
                fontSize: '12.5px',
                color: 'var(--danger)',
                borderColor: 'rgba(239, 68, 68, 0.25)',
                background: 'rgba(239, 68, 68, 0.06)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              <LogOut size={14} style={{ flexShrink: 0 }} />
              <span style={{ whiteSpace: 'nowrap' }}>{lang === 'en' ? navTitles.logout.en : navTitles.logout.ar}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* MOBILE HEADER */}
      <header className="mobile-header glass-panel no-print">
        <span 
          onClick={() => navigateTo('dashboard')}
          style={{ fontWeight: '900', fontSize: '18px', cursor: 'pointer', background: 'linear-gradient(135deg, var(--primary), var(--secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
        >
          BEASTMODE
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {/* Smart Cloud Sync Status Badge */}
          <CloudSyncStatusBadge lang={lang} />
          {/* Mini Language Switcher */}
          <button
            onClick={() => handleLanguageChange(lang === 'en' ? 'ar' : 'en')}
            className="secondary-btn"
            style={{ padding: '5px 8px', fontSize: '11px', borderRadius: '8px' }}
          >
            {lang === 'en' ? 'ع' : 'EN'}
          </button>
          <ThemeToggle />
        </div>
      </header>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="mobile-nav glass-panel no-print">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => navigateTo(item.id)}
            className={`mobile-nav-item ${currentView === item.id ? 'active' : ''}`}
          >
            {item.icon}
            <span>{lang === 'en' ? navTitles[item.id].en.replace(/ ⚡| 🗓️| 📚| 📊| 👤/, '') : navTitles[item.id].ar.replace(/ ⚡| 🗓️| 📚| 📊| 👤/, '')}</span>
          </button>
        ))}
      </nav>

      {/* MAIN VIEWPORT */}
      <main className="main-content">
        <Suspense fallback={<PageLoaderFallback />}>
          {currentView === 'dashboard' && (
            <Dashboard lang={lang} onNavigate={navigateTo} user={user} />
          )}

          {currentView === 'myplan' && (
            <MyPlan lang={lang} onNavigate={navigateTo} onboardingCompleted={onboardingCompleted} />
          )}

          {currentView === 'library' && (
            <ExerciseLibrary lang={lang} />
          )}

          {currentView === 'stats' && (
            <Stats lang={lang} />
          )}

          {currentView === 'profile' && (
            <Profile lang={lang} onLanguageChange={handleLanguageChange} onNavigate={navigateTo} onLogout={handleLogout} />
          )}
        </Suspense>
      </main>

      {/* GLOBAL WORKOUT SESSION PLAYER, MINI-BAR & SPEED DIAL */}
      <GlobalWorkoutPlayer lang={lang} />
      <FloatingWorkoutBar lang={lang} />
      <FloatingSpeedDial lang={lang} />

      {/* PWA UPDATE NOTIFICATION BANNER */}
      {pwaUpdateAvailable && (
        <div
          style={{
            position: 'fixed',
            bottom: '80px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 99999,
            background: 'rgba(15, 23, 42, 0.95)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid var(--primary)',
            padding: '12px 20px',
            borderRadius: '16px',
            boxShadow: '0 10px 30px rgba(0, 210, 255, 0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            maxWidth: '90vw',
            animation: 'fadeIn 0.3s ease',
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#fff' }}>
            {lang === 'en' ? '🚀 New BeastMode version available!' : '🚀 إصدار جديد من BeastMode متاح!'}
          </div>
          <button
            onClick={() => triggerPwaUpdate()}
            className="glow-btn"
            style={{
              padding: '6px 14px',
              fontSize: '12px',
              fontWeight: '900',
              borderRadius: '8px',
            }}
          >
            {lang === 'en' ? 'Update Now ⚡' : 'تحديث الآن ⚡'}
          </button>
          <button
            onClick={() => setPwaUpdateAvailable(false)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: '16px',
              padding: '2px 6px',
            }}
            title={lang === 'en' ? 'Dismiss' : 'إغلاق'}
          >
            ✕
          </button>
        </div>
      )}

      {/* ONE-TIME PASSWORD SETUP PROMPT FOR EXISTING / UNSECURED ACCOUNTS */}
      {showSetPasswordModal && (
        <SetPasswordModal
          lang={lang}
          userEmail={userProfileEmail}
          onClose={() => setShowSetPasswordModal(false)}
          onSuccess={() => {
            setShowSetPasswordModal(false);
          }}
        />
      )}

      {/* PWA Mobile Installation Prompt Floating Banner */}
      <PWAInstallPrompt lang={lang} />
    </div>
  );
}

export default App;
