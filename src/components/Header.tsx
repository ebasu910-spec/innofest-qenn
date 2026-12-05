import {useEffect, useRef, useState} from 'react';
import {
  MessageSquare,
  User,
  Home,
  ShieldCheck,
  Briefcase,
  FolderOpen,
  LogOut,
  ChevronDown,
  Menu,
  X,
  AlertTriangle,
  Search,
  BookOpen,
} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {useTheme} from '../context/ThemeContext.tsx';
import {apiFetch} from '../lib/api.ts';
import {BRAND_CONFIG} from '../lib/brand.config.ts';
import {AccessibilityControls} from './AccessibilityControls.tsx';

export type AppRoute =
  | '/'
  | '/bot'
  | '/auth'
  | '/profile'
  | '/profile/lawyers'
  | '/profile/cases'
  | '/admin/verification'
  | '/constitution'
  | '/situations'
  | `/situations/${string}`
  | '/templates'
  | '/calculators'
  | '/map'
  | '/sos'
  | '/academy'
  | '/blog'
  | '/lawyers'
  | '/pricing'
  | '/about'
  | '/faq'
  | '/contacts'
  | '/privacy'
  | '/terms'
  | '/dev/glyphs'
  | '/404';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: AppRoute) => void;
  onOpenSearch?: () => void;
}

export function Header({currentPath, onNavigate, onOpenSearch}: HeaderProps) {
  const {language, setLanguage, t} = useI18n();
  const {user, logout, refreshSession} = useAuth();
  const {theme} = useTheme();
  const [openDropdown, setOpenDropdown] = useState<'knowledge' | 'profile' | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const isMinor = Boolean(user?.isMinor);
  const isAdmin = user?.role === 'ADMIN';
  const isKk = language === 'kk';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'k' || e.code === 'KeyK')) {
        if (onOpenSearch) {
          e.preventDefault();
          onOpenSearch();
        }
        return;
      }

      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileMenuOpen(false);
        setShortcutsOpen(false);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (isInput) return;

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === '/') {
        if (onOpenSearch) {
          e.preventDefault();
          onOpenSearch();
        } else {
          const searchInput = document.querySelector<HTMLInputElement>('input[data-global-search="1"]');
          if (searchInput) {
            e.preventDefault();
            searchInput.focus();
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onNavigate, onOpenSearch]);

  const go = (path: AppRoute) => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    onNavigate(path);
  };

  const toggleLanguage = async (nextLang: 'ru' | 'kk') => {
    setLanguage(nextLang);
    if (user) {
      try {
        await apiFetch('/api/auth/language', {
          method: 'PATCH',
          body: {language: nextLang},
        });
        await refreshSession();
      } catch {
        // ignore
      }
    }
  };

  const navLinkClass = (active: boolean) =>
    `px-3 py-2 rounded-xl text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'bg-[#14213D] dark:bg-[#B8860B] text-white dark:text-[#0F1623]'
        : 'text-[#14213D]/80 dark:text-[#F3F4F6]/80 hover:text-[#14213D] dark:hover:text-white hover:bg-[#14213D]/5 dark:hover:bg-white/10'
    }`;

  const knowledgeActive = ['/constitution', '/situations', '/academy', '/templates', '/calculators', '/map', '/blog'].some(
    (r) => currentPath.startsWith(r)
  );

  const initials = user
    ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'П'
    : '';

  return (
    <>
      <header
        ref={headerRef}
        className={`sticky top-0 z-30 border-b border-[#14213D]/10 dark:border-white/10 bg-white/85 dark:bg-[#0F1623]/85 backdrop-blur-md transition-shadow duration-200 ${
          scrolled ? 'shadow-[0_4px_20px_rgba(20,33,61,0.06)]' : ''
        }`}
      >
        <div
          className={`max-w-[1200px] mx-auto px-3 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-3 transition-all duration-200 ${
            scrolled ? 'h-16' : 'h-[72px]'
          }`}
        >
          {/* Left: Shield Logo Mark (36px) + Brand Name ONLY (no tagline in header) */}
          <button
            type="button"
            onClick={() => go('/')}
            className="inline-flex items-center gap-1.5 sm:gap-2.5 text-left whitespace-nowrap shrink-0 min-w-0 cursor-pointer"
          >
            <img
              src={theme === 'dark' ? BRAND_CONFIG.logoMarkDark : BRAND_CONFIG.logoMark}
              alt={BRAND_CONFIG.name}
              width={36}
              height={36}
              decoding="async"
              fetchPriority="high"
              className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 object-contain"
            />
            <span className="font-bold text-sm sm:text-lg tracking-[0.03em] sm:tracking-[0.04em] text-[#121C36] dark:text-[#F3F4F6]">
              {BRAND_CONFIG.name}
            </span>
          </button>

          {/* Center: 5 clean desktop navigation items */}
          <nav
            className="hidden lg:flex items-center gap-1 relative"
            aria-label={isKk ? 'Негізгі навигация' : 'Основная навигация'}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button type="button" onClick={() => go('/')} className={navLinkClass(currentPath === '/')}>
              {t.nav.home}
            </button>

            <button type="button" onClick={() => go('/bot')} className={navLinkClass(currentPath === '/bot')}>
              {t.nav.bot}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((p) => (p === 'knowledge' ? null : 'knowledge'))}
                className={`${navLinkClass(knowledgeActive)} inline-flex items-center gap-1`}
              >
                <span>{t.nav.knowledge}</span>
                <ChevronDown className="w-4 h-4 opacity-70" strokeWidth={1.5} />
              </button>
              {openDropdown === 'knowledge' && (
                <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 shadow-[0_8px_30px_rgba(20,33,61,0.12)] p-2 z-50 space-y-0.5">
                  <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#14213D]/45 dark:text-[#F3F4F6]/45">
                    {isKk ? 'Заңдар мен оқу' : 'Законы и обучение'}
                  </div>
                  <button
                    type="button"
                    onClick={() => go('/constitution')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F7F8FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {isKk ? 'ҚР Конституциясы және кодекстер' : 'Конституция РК и кодексы'}
                  </button>
                  <button
                    type="button"
                    onClick={() => go('/situations')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F7F8FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {isKk ? '12 өмірлік жағдай' : '12 жизненных ситуаций'}
                  </button>
                  <button
                    type="button"
                    onClick={() => go('/academy')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F7F8FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {isKk ? 'Құқықтық паспорт және Академия' : 'Правовой паспорт и Академия'}
                  </button>
                  <button
                    type="button"
                    onClick={() => go('/blog')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F7F8FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {isKk ? 'Құқықтық блог' : 'Правовой блог'}
                  </button>
                  <div className="my-1.5 border-t border-[#14213D]/8 dark:border-white/10" />
                  <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#14213D]/45 dark:text-[#F3F4F6]/45">
                    {isKk ? 'Құралдар' : 'Инструменты'}
                  </div>
                  <button
                    type="button"
                    onClick={() => go('/templates')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F7F8FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {isKk ? 'Құжат үлгілері (20)' : 'Библиотека шаблонов (20)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => go('/calculators')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F7F8FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {isKk ? 'Құқықтық калькуляторлар' : 'Калькуляторы РК (МРП)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => go('/map')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F7F8FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {isKk ? 'Тегін көмек картасы' : 'Карта бесплатной помощи'}
                  </button>
                </div>
              )}
            </div>

            {!isMinor && (
              <button
                type="button"
                onClick={() => go('/profile/lawyers')}
                className={navLinkClass(currentPath === '/profile/lawyers' || currentPath === '/lawyers')}
              >
                {t.nav.vacancies}
              </button>
            )}

            <button
              type="button"
              onClick={() => go('/profile')}
              className={navLinkClass(currentPath === '/profile' || currentPath === '/profile/cases' || currentPath === '/admin/verification')}
            >
              {t.nav.profile}
            </button>
          </nav>

          {/* Right: Search + Accessibility + RU/KK + Compact SOS + Avatar/Login */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                title={isKk ? 'Жылдам іздеу (Ctrl+K немесе /)' : 'Быстрый поиск (Ctrl+K или /)'}
                aria-label={isKk ? 'Іздеу' : 'Поиск'}
                className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-2 rounded-xl border border-[#14213D]/12 dark:border-white/15 bg-white dark:bg-[#161F30] text-xs font-medium text-[#14213D]/80 dark:text-[#F3F4F6]/80 hover:border-[#14213D]/25 dark:hover:border-white/30 transition-all duration-200 cursor-pointer min-h-[38px] sm:min-h-[40px]"
              >
                <Search className="w-4 h-4" strokeWidth={1.5} />
                <span className="hidden xl:inline text-[11px] opacity-60 tabular-nums">Ctrl+K</span>
              </button>
            )}

            <div className="hidden sm:block">
              <AccessibilityControls onOpenShortcuts={() => setShortcutsOpen(true)} />
            </div>

            <div className="inline-flex rounded-xl border border-[#14213D]/12 dark:border-white/15 bg-white dark:bg-[#161F30] p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => void toggleLanguage('ru')}
                className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-[10px] text-xs font-semibold cursor-pointer min-h-[32px] sm:min-h-[34px] transition-colors duration-200 ${
                  language === 'ru'
                    ? 'bg-[#14213D] dark:bg-[#B8860B] text-white dark:text-[#0F1623]'
                    : 'bg-transparent text-[#14213D]/75 dark:text-[#F3F4F6]/75 hover:text-[#14213D]'
                }`}
              >
                RU
              </button>
              <button
                type="button"
                onClick={() => void toggleLanguage('kk')}
                className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-[10px] text-xs font-semibold cursor-pointer min-h-[32px] sm:min-h-[34px] transition-colors duration-200 ${
                  language === 'kk'
                    ? 'bg-[#14213D] dark:bg-[#B8860B] text-white dark:text-[#0F1623]'
                    : 'bg-transparent text-[#14213D]/75 dark:text-[#F3F4F6]/75 hover:text-[#14213D]'
                }`}
              >
                KK
              </button>
            </div>

            <button
              type="button"
              onClick={() => go('/sos')}
              title="SOS"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors duration-200 whitespace-nowrap cursor-pointer min-h-[40px]"
            >
              <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
              <span>SOS</span>
            </button>

            {user ? (
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((p) => (p === 'profile' ? null : 'profile'))}
                  aria-expanded={openDropdown === 'profile'}
                  className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-[#14213D]/12 dark:border-white/15 bg-white dark:bg-[#161F30] hover:border-[#14213D]/25 transition-all duration-200 cursor-pointer min-h-[40px]"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#14213D] dark:bg-[#B8860B] text-white dark:text-[#0F1623] text-xs font-semibold inline-flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                  <span className="hidden xl:inline text-xs font-semibold max-w-[100px] truncate">
                    {user.firstName}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-60" strokeWidth={1.5} />
                </button>
                {openDropdown === 'profile' && (
                  <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 shadow-[0_8px_30px_rgba(20,33,61,0.12)] p-2 z-50 space-y-1">
                    <div className="px-3 py-2 border-b border-[#14213D]/8 dark:border-white/10">
                      <div className="text-xs font-semibold truncate">
                        {user.lastName} {user.firstName}
                      </div>
                      <div className="text-[11px] opacity-60 truncate">{user.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => go('/profile')}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F7F8FA] dark:hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                    >
                      <User className="w-4 h-4 opacity-70" strokeWidth={1.5} />
                      <span>{t.nav.profile}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => go('/profile/cases')}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F7F8FA] dark:hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4 opacity-70" strokeWidth={1.5} />
                      <span>{t.nav.cases}</span>
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => go('/admin/verification')}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#B8860B] hover:bg-[#F5B301]/10 flex items-center gap-2 cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
                        <span>{t.nav.admin}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void logout().then(() => go('/'))}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" strokeWidth={1.5} />
                      <span>{t.nav.logout}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => go('/auth')}
                className="px-2.5 sm:px-4 py-2 rounded-xl bg-[#14213D] dark:bg-[#B8860B] text-white dark:text-[#0F1623] text-xs font-semibold hover:opacity-90 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] sm:min-h-[40px]"
              >
                {t.nav.login}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={isKk ? 'Бөлімдер мәзірі' : 'Меню разделов'}
              className="lg:hidden p-1.5 sm:p-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 text-[#14213D] dark:text-[#F3F4F6] cursor-pointer min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] inline-flex items-center justify-center shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" strokeWidth={1.5} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {/* Tablet/Mobile Slide-down Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#14213D]/10 dark:border-white/10 bg-white dark:bg-[#161F30] px-4 py-4 space-y-4 max-h-[calc(100vh-4.5rem)] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <AccessibilityControls onOpenShortcuts={() => setShortcutsOpen(true)} compact />
              <button
                type="button"
                onClick={() => go('/sos')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer min-h-[40px]"
              >
                <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
                <span>SOS</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              <button type="button" onClick={() => go('/')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                {t.nav.home}
              </button>
              <button type="button" onClick={() => go('/bot')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                {t.nav.bot}
              </button>
              {!isMinor && (
                <button type="button" onClick={() => go('/profile/lawyers')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                  {t.nav.vacancies}
                </button>
              )}
              <button type="button" onClick={() => go(user ? '/profile' : '/auth')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                {user ? t.nav.profile : t.nav.login}
              </button>
              <button type="button" onClick={() => go('/constitution')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                {isKk ? 'ҚР Конституциясы' : 'Конституция РК'}
              </button>
              <button type="button" onClick={() => go('/situations')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                {isKk ? '12 жағдай' : '12 ситуаций'}
              </button>
              <button type="button" onClick={() => go('/templates')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                {isKk ? 'Үлгілер (20)' : 'Шаблоны (20)'}
              </button>
              <button type="button" onClick={() => go('/calculators')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                {isKk ? 'Калькуляторлар' : 'Калькуляторы'}
              </button>
              <button type="button" onClick={() => go('/map')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                {isKk ? 'Көмек картасы' : 'Карта помощи'}
              </button>
              <button type="button" onClick={() => go('/academy')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                {isKk ? 'Құқықтық паспорт' : 'Правовой паспорт'}
              </button>
              <button type="button" onClick={() => go('/blog')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                {isKk ? 'Құқықтық блог' : 'Правовой блог'}
              </button>
              <button type="button" onClick={() => go('/pricing')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                {isKk ? 'Тарифтер' : 'Тарифы'}
              </button>
              <button type="button" onClick={() => go('/about')} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-left cursor-pointer min-h-[44px]">
                {isKk ? 'Жоба туралы' : 'О проекте'}
              </button>
              {isAdmin && (
                <button type="button" onClick={() => go('/admin/verification')} className="p-3 rounded-xl bg-[#F5B301]/15 text-[#B8860B] text-left cursor-pointer min-h-[44px] col-span-2">
                  {t.nav.admin}
                </button>
              )}
            </div>
            {user && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => go('/profile/cases')}
                  className="flex-1 py-2.5 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] text-xs font-semibold cursor-pointer min-h-[44px]"
                >
                  {t.nav.cases}
                </button>
                <button
                  type="button"
                  onClick={() => void logout().then(() => go('/'))}
                  className="flex-1 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 text-xs font-semibold text-red-600 cursor-pointer min-h-[44px]"
                >
                  {t.nav.logout}
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Shortcuts Help Modal */}
      {shortcutsOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setShortcutsOpen(false)}>
          <div
            className="bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-[0_8px_30px_rgba(20,33,61,0.16)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base">{isKk ? 'Пернетақта таңбашалары' : 'Горячие клавиши'}</h3>
              <button type="button" onClick={() => setShortcutsOpen(false)} className="p-1.5 rounded-lg hover:bg-[#F7F8FA] dark:hover:bg-white/10 cursor-pointer">
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <ul className="space-y-2.5 text-xs">
              <li className="flex items-center justify-between">
                <span>{isKk ? 'Жылдам іздеу терезесі' : 'Быстрый поиск по сайту'}</span>
                <kbd className="px-2 py-1 rounded-lg bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/12 dark:border-white/12 tabular-nums font-semibold">Ctrl+K /</kbd>
              </li>
              <li className="flex items-center justify-between">
                <span>{isKk ? 'Осы терезені ашу' : 'Показать подсказки клавиш'}</span>
                <kbd className="px-2 py-1 rounded-lg bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/12 dark:border-white/12 tabular-nums font-semibold">?</kbd>
              </li>
              <li className="flex items-center justify-between">
                <span>{isKk ? 'Мәзірді жабу' : 'Закрыть окна и меню'}</span>
                <kbd className="px-2 py-1 rounded-lg bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/12 dark:border-white/12 tabular-nums font-semibold">Esc</kbd>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Mobile bottom navigation bar (5 items, >= 44px touch targets) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[#14213D]/10 dark:border-white/10 bg-white/95 dark:bg-[#0F1623]/95 backdrop-blur-md h-16 px-1 flex items-center justify-around"
        aria-label={isKk ? 'Мобильді навигация' : 'Мобильная навигация'}
      >
        <button
          type="button"
          onClick={() => go('/')}
          className={`flex-1 min-w-0 px-0.5 flex flex-col items-center justify-center min-h-[44px] text-[10px] sm:text-[11px] font-semibold leading-tight ${
            currentPath === '/' ? 'text-[#1D4ED8] dark:text-[#93C5FD]' : 'text-[#14213D]/65 dark:text-[#F3F4F6]/65'
          }`}
        >
          <Home className="w-5 h-5 mb-0.5 shrink-0" strokeWidth={1.5} />
          <span className="truncate max-w-full">{t.nav.home}</span>
        </button>
        <button
          type="button"
          onClick={() => go('/bot')}
          className={`flex-1 min-w-0 px-0.5 flex flex-col items-center justify-center min-h-[44px] text-[10px] sm:text-[11px] font-semibold leading-tight ${
            currentPath === '/bot' ? 'text-[#1D4ED8] dark:text-[#93C5FD]' : 'text-[#14213D]/65 dark:text-[#F3F4F6]/65'
          }`}
        >
          <MessageSquare className="w-5 h-5 mb-0.5 shrink-0" strokeWidth={1.5} />
          <span className="truncate max-w-full">{t.nav.bot}</span>
        </button>
        <button
          type="button"
          onClick={() => go('/constitution')}
          className={`flex-1 min-w-0 px-0.5 flex flex-col items-center justify-center min-h-[44px] text-[10px] sm:text-[11px] font-semibold leading-tight ${
            knowledgeActive ? 'text-[#1D4ED8] dark:text-[#93C5FD]' : 'text-[#14213D]/65 dark:text-[#F3F4F6]/65'
          }`}
        >
          <BookOpen className="w-5 h-5 mb-0.5 shrink-0" strokeWidth={1.5} />
          <span className="truncate max-w-full">{t.nav.knowledge}</span>
        </button>
        {!isMinor && (
          <button
            type="button"
            onClick={() => go('/profile/lawyers')}
            className={`flex-1 min-w-0 px-0.5 flex flex-col items-center justify-center min-h-[44px] text-[10px] sm:text-[11px] font-semibold leading-tight ${
              currentPath === '/profile/lawyers' || currentPath === '/lawyers'
                ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
                : 'text-[#14213D]/65 dark:text-[#F3F4F6]/65'
            }`}
          >
            <Briefcase className="w-5 h-5 mb-0.5 shrink-0" strokeWidth={1.5} />
            <span className="truncate max-w-full">{t.nav.vacancies}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => go(user ? '/profile' : '/auth')}
          className={`flex-1 min-w-0 px-0.5 flex flex-col items-center justify-center min-h-[44px] text-[10px] sm:text-[11px] font-semibold leading-tight ${
            currentPath === '/profile' || currentPath === '/auth'
              ? 'text-[#1D4ED8] dark:text-[#93C5FD]'
              : 'text-[#14213D]/65 dark:text-[#F3F4F6]/65'
          }`}
        >
          <User className="w-5 h-5 mb-0.5 shrink-0" strokeWidth={1.5} />
          <span className="truncate max-w-full">{user ? t.nav.profile : t.nav.login}</span>
        </button>
      </nav>
    </>
  );
}
