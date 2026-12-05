import {useEffect, useRef, useState} from 'react';
import {Check, ChevronDown, Download, Eye, Keyboard, Moon, SlidersHorizontal, Sun} from 'lucide-react';
import {useTheme} from '../context/ThemeContext.tsx';
import {useI18n} from '../context/I18nContext.tsx';
import {usePWAInstall} from '../hooks/usePWAInstall.ts';

interface AccessibilityControlsProps {
  onOpenShortcuts?: () => void;
  compact?: boolean;
}

export function AccessibilityControls({onOpenShortcuts, compact = false}: AccessibilityControlsProps) {
  const {theme, toggleTheme, fontScale, cycleFontScale, highContrast, toggleHighContrast} = useTheme();
  const {language, t} = useI18n();
  const {isInstallable, installApp} = usePWAInstall();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isKk = language === 'kk';

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={t.nav.accessibilitySettings}
        className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-[#14213D]/12 dark:border-white/15 bg-white dark:bg-[#161F30] text-xs font-medium text-[#14213D] dark:text-[#F3F4F6] hover:border-[#14213D]/25 dark:hover:border-white/30 transition-all duration-200 cursor-pointer min-h-[40px]"
      >
        <SlidersHorizontal className="w-4 h-4 text-[#14213D]/75 dark:text-[#F3F4F6]/80" strokeWidth={1.5} />
        {!compact && (
          <span className="hidden 2xl:inline whitespace-nowrap">{t.nav.accessibilitySettings}</span>
        )}
        <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} strokeWidth={1.5} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12 shadow-[0_8px_30px_rgba(20,33,61,0.12)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)] p-3.5 z-50 space-y-3 text-sm"
        >
          <div className="text-xs font-semibold text-[#14213D]/60 dark:text-[#F3F4F6]/60 px-1">
            {t.nav.accessibilitySettings}
          </div>

          {/* Font size A- / A+ */}
          <div className="flex items-center justify-between gap-3 px-2 py-2 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623]">
            <span className="text-xs font-medium">{isKk ? 'Қаріп өлшемі' : 'Размер шрифта'}</span>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => cycleFontScale(-1)}
                disabled={fontScale === 'normal'}
                aria-label={isKk ? 'Мәтінді кішірейту' : 'Уменьшить шрифт'}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12 text-xs font-semibold disabled:opacity-35 hover:border-[#14213D]/30 cursor-pointer transition-colors"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => cycleFontScale(1)}
                disabled={fontScale === 'xlarge'}
                aria-label={isKk ? 'Мәтінді үлкейту' : 'Увеличить шрифт'}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12 text-xs font-semibold disabled:opacity-35 hover:border-[#14213D]/30 cursor-pointer transition-colors"
              >
                A+
              </button>
            </div>
          </div>

          {/* High contrast */}
          <button
            type="button"
            onClick={toggleHighContrast}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-[#F7F8FA] dark:hover:bg-[#0F1623] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-xs font-medium">
              <Eye className="w-4 h-4 text-[#1D4ED8] dark:text-[#93C5FD]" strokeWidth={1.5} />
              <span>{isKk ? 'Жоғары контраст' : 'Высокая контрастность'}</span>
            </span>
            <span
              className={`w-5 h-5 rounded-md inline-flex items-center justify-center border transition-colors ${
                highContrast
                  ? 'bg-[#B8860B] border-[#B8860B] text-white'
                  : 'border-[#14213D]/20 dark:border-white/20'
              }`}
            >
              {highContrast && <Check className="w-3.5 h-3.5" strokeWidth={2} />}
            </span>
          </button>

          {/* Theme */}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-[#F7F8FA] dark:hover:bg-[#0F1623] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-xs font-medium">
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#F5B301]" strokeWidth={1.5} />
              ) : (
                <Moon className="w-4 h-4 text-[#14213D]/75" strokeWidth={1.5} />
              )}
              <span>
                {theme === 'dark'
                  ? isKk
                    ? 'Жарық тақырып'
                    : 'Светлая тема'
                  : isKk
                    ? 'Қараңғы тақырып'
                    : 'Тёмная тема'}
              </span>
            </span>
            <span className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#93C5FD]">
              {theme === 'dark' ? (isKk ? 'Қосу' : 'Вкл.') : isKk ? 'Өту' : 'Перекл.'}
            </span>
          </button>

          {onOpenShortcuts && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenShortcuts();
              }}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-[#F7F8FA] dark:hover:bg-[#0F1623] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-xs font-medium">
                <Keyboard className="w-4 h-4 text-[#14213D]/70 dark:text-[#F3F4F6]/70" strokeWidth={1.5} />
                <span>{isKk ? 'Пернетақта таңбашалары' : 'Горячие клавиши'}</span>
              </span>
              <span className="text-[11px] font-semibold opacity-60 tabular-nums">?</span>
            </button>
          )}

          {isInstallable && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                void installApp();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#F5B301]/10 hover:bg-[#F5B301]/20 text-xs font-semibold text-[#14213D] dark:text-[#F3F4F6] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#B8860B]" strokeWidth={1.5} />
              <span>{t.pwa.installBtn}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
