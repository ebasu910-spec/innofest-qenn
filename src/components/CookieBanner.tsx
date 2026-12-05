import {useState} from 'react';
import {Cookie, X} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';

interface CookieBannerProps {
  onNavigate: (path: string) => void;
}

export function CookieBanner({onNavigate}: CookieBannerProps) {
  const {language} = useI18n();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('zakon_cookie_ok') === '1';
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const accept = () => {
    try {
      localStorage.setItem('zakon_cookie_ok', '1');
    } catch {
      // ignore
    }
    setDismissed(true);
  };

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 right-4 md:left-6 md:right-auto md:max-w-md z-40 bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12 rounded-2xl p-5 shadow-[0_8px_30px_rgba(20,33,61,0.12)]">
      <div className="flex items-start gap-3">
        <Cookie className="w-5 h-5 text-[#B8860B] shrink-0 mt-0.5" strokeWidth={1.5} />
        <div className="flex-1 space-y-2.5 text-xs text-[#14213D]/80 dark:text-[#F3F4F6]/80 leading-relaxed">
          <p>
            {language === 'kk'
              ? 'Біз сессияны, тілді және таңдаулы баптауларды сақтау үшін техникалық cookie файлдарын қолданамыз.'
              : 'Мы используем технические файлы cookie для сохранения сессии, выбранного языка и настроек доступности.'}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={accept}
              className="px-4 py-2 rounded-xl bg-[#14213D] dark:bg-[#B8860B] text-white dark:text-[#0F1623] font-semibold cursor-pointer min-h-[38px]"
            >
              {language === 'kk' ? 'Түсінікті' : 'Принять'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/privacy')}
              className="text-[#1D4ED8] dark:text-[#93C5FD] font-semibold hover:underline underline-offset-4 cursor-pointer"
            >
              {language === 'kk' ? 'Құпиялылық саясаты' : 'Политика конфиденциальности'}
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={accept}
          aria-label="Закрыть уведомление"
          className="p-1 text-[#14213D]/50 dark:text-white/50 hover:text-[#14213D] dark:hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
