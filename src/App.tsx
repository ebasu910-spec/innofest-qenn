import {useEffect, useState} from 'react';
import {AnimatePresence, motion, MotionConfig} from 'motion/react';
import {I18nProvider} from './context/I18nContext.tsx';
import {AuthProvider, useAuth} from './context/AuthContext.tsx';
import {ThemeProvider} from './context/ThemeContext.tsx';
import {Header, type AppRoute} from './components/Header.tsx';
import {Footer} from './components/Footer.tsx';
import {BackToTopButton} from './components/BackToTopButton.tsx';
import {CookieBanner} from './components/CookieBanner.tsx';
import {OfflineIndicator} from './components/PWAControls.tsx';
import {GlobalSearchModal} from './components/GlobalSearchModal.tsx';
import {OnboardingModal} from './components/OnboardingModal.tsx';
import {BrandSplashIntro} from './components/BrandSplashIntro.tsx';
import {HomePage} from './pages/HomePage.tsx';
import {BotPage} from './pages/BotPage.tsx';
import {AuthPage} from './pages/AuthPage.tsx';
import {ProfilePage} from './pages/ProfilePage.tsx';
import {AdminVerificationPage} from './pages/AdminVerificationPage.tsx';
import {ConstitutionPage} from './pages/ConstitutionPage.tsx';
import {SituationsPage} from './pages/SituationsPage.tsx';
import {TemplatesPage} from './pages/TemplatesPage.tsx';
import {CalculatorsPage} from './pages/CalculatorsPage.tsx';
import {MapPage} from './pages/MapPage.tsx';
import {SosPage} from './pages/SosPage.tsx';
import {AcademyAndPassportPage} from './pages/AcademyAndPassportPage.tsx';
import {BlogAndInfoPages} from './pages/BlogAndInfoPages.tsx';
import {DevGlyphsPage} from './pages/DevGlyphsPage.tsx';
import {pageFadeProps} from './lib/motion.ts';

function normalizePath(pathname: string): AppRoute {
  if (pathname === '/' || pathname === '') return '/';
  if (pathname.startsWith('/bot')) return '/bot';
  if (pathname.startsWith('/auth') || pathname.startsWith('/login') || pathname.startsWith('/register')) {
    return '/auth';
  }
  if (pathname.startsWith('/profile/lawyers') || pathname === '/lawyers') return '/profile/lawyers';
  if (pathname.startsWith('/profile/cases')) return '/profile/cases';
  if (pathname.startsWith('/profile')) return '/profile';
  if (pathname.startsWith('/admin/verification')) return '/admin/verification';
  if (pathname.startsWith('/constitution')) return '/constitution';
  if (pathname.startsWith('/situations/')) return pathname as AppRoute;
  if (pathname === '/situations') return '/situations';
  if (pathname.startsWith('/templates')) return '/templates';
  if (pathname.startsWith('/calculators')) return '/calculators';
  if (pathname.startsWith('/map')) return '/map';
  if (pathname.startsWith('/sos')) return '/sos';
  if (pathname.startsWith('/academy')) return '/academy';
  if (pathname.startsWith('/blog')) return '/blog';
  if (pathname.startsWith('/pricing')) return '/pricing';
  if (pathname.startsWith('/about')) return '/about';
  if (pathname.startsWith('/faq')) return '/faq';
  if (pathname.startsWith('/contacts')) return '/contacts';
  if (pathname.startsWith('/privacy')) return '/privacy';
  if (pathname.startsWith('/terms')) return '/terms';
  if (pathname === '/dev/glyphs' && !import.meta.env.PROD) return '/dev/glyphs';
  return '/404';
}

function AppShell() {
  const {user} = useAuth();
  const [currentPath, setCurrentPath] = useState<AppRoute>(() =>
    normalizePath(window.location.pathname)
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const checkPendingOnboarding = () => {
      try {
        if (user && localStorage.getItem('zakon_onboarding_pending') === '1') {
          localStorage.removeItem('zakon_onboarding_pending');
          setOnboardingOpen(true);
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('zakon:onboarding', checkPendingOnboarding);
    return () => window.removeEventListener('zakon:onboarding', checkPendingOnboarding);
  }, [user]);

  const navigate = (path: AppRoute) => {
    const normalized = normalizePath(path);
    if (window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
    setCurrentPath(normalized);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const isInfoRoute = ['/blog', '/pricing', '/about', '/faq', '/contacts', '/privacy', '/terms', '/404'].includes(
    currentPath
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] dark:bg-[#0F1623] text-[#14213D] dark:text-[#F3F4F6] transition-colors duration-200 bg-[radial-gradient(ellipse_at_top,rgba(29,78,216,0.035),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(184,134,11,0.05),transparent_55%)]">
      <BrandSplashIntro />
      <OfflineIndicator />
      <Header
        currentPath={currentPath}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
      />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div key={currentPath} {...pageFadeProps}>
            {currentPath === '/' && <HomePage onNavigate={navigate} />}
            {currentPath === '/bot' && <BotPage onNavigate={navigate} />}
            {currentPath === '/auth' && <AuthPage onNavigate={navigate} />}
            {currentPath === '/profile' && <ProfilePage initialTab="OVERVIEW" onNavigate={navigate} />}
            {currentPath === '/profile/lawyers' && (
              <ProfilePage initialTab="VACANCIES" onNavigate={navigate} />
            )}
            {currentPath === '/profile/cases' && (
              <ProfilePage initialTab="CASES" onNavigate={navigate} />
            )}
            {currentPath === '/admin/verification' && <AdminVerificationPage />}
            {currentPath === '/constitution' && <ConstitutionPage onNavigate={navigate} />}
            {currentPath.startsWith('/situations') && (
              <SituationsPage currentPath={currentPath} onNavigate={navigate} />
            )}
            {currentPath === '/templates' && <TemplatesPage onNavigate={navigate} />}
            {currentPath === '/calculators' && <CalculatorsPage onNavigate={navigate} />}
            {currentPath === '/map' && <MapPage />}
            {currentPath === '/sos' && <SosPage onNavigate={navigate} />}
            {currentPath === '/academy' && <AcademyAndPassportPage onNavigate={navigate} />}
            {currentPath === '/dev/glyphs' && !import.meta.env.PROD && <DevGlyphsPage />}
            {isInfoRoute && <BlogAndInfoPages currentPath={currentPath} onNavigate={navigate} />}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer onNavigate={(p) => navigate(p as AppRoute)} />
      <BackToTopButton />
      <CookieBanner onNavigate={(p) => navigate(p as AppRoute)} />
      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />
      <OnboardingModal
        open={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
        onNavigate={navigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider>
            <AppShell />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
