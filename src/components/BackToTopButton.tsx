import {useEffect, useState} from 'react';
import {ArrowUp} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';

export function BackToTopButton() {
  const {language} = useI18n();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 600);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
      aria-label={language === 'kk' ? 'Жоғарыға' : 'Наверх'}
      className="fixed bottom-20 md:bottom-6 right-5 z-40 inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-full bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] shadow-[0_8px_30px_rgba(20,33,61,0.16)] border border-[#14213D]/15 dark:border-white/15 text-xs font-semibold hover:opacity-95 transition-all cursor-pointer"
    >
      <ArrowUp className="w-4 h-4" strokeWidth={1.5} />
      <span>{language === 'kk' ? 'Жоғары' : 'Наверх'}</span>
    </button>
  );
}
