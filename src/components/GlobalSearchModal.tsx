import {useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {ArrowRight, BookOpen, Compass, FileText, Search, X} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {apiFetch} from '../lib/api.ts';
import {LIFE_SITUATIONS} from '../shared/situationsSeed.ts';
import {localizeLegalCategory} from '../shared/categories.ts';
import type {KnowledgeArticleData} from '../shared/types.ts';
import type {AppRoute} from './Header.tsx';
import {INTERACTION_TRANSITION, MOTION_EASE} from '../lib/motion.ts';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (path: AppRoute) => void;
}

interface SearchResultItem {
  id: string;
  group: 'page' | 'situation' | 'article';
  title: string;
  subtitle: string;
  route: AppRoute;
  prefillPrompt?: string;
}

const STATIC_PAGES: Array<{route: AppRoute; titleRu: string; titleKk: string; subRu: string; subKk: string}> = [
  {route: '/bot', titleRu: 'ИИ-Бот консультант', titleKk: 'ЖИ-Бот кеңесші', subRu: 'Ответ со статьями РК', subKk: 'ҚР баптарымен жауап'},
  {route: '/constitution', titleRu: 'Конституция РК и кодексы', titleKk: 'ҚР Конституциясы және кодекстер', subRu: 'Поиск статей и простое объяснение', subKk: 'Баптарды іздеу және түсіндіру'},
  {route: '/situations', titleRu: 'Жизненные ситуации', titleKk: 'Өмірлік жағдайлар', subRu: '12 пошаговых алгоритмов', subKk: '12 қадамдық нұсқаулық'},
  {route: '/templates', titleRu: 'Шаблоны документов', titleKk: 'Құжат үлгілері', subRu: '20 готовых заявлений в PDF и DOCX', subKk: 'PDF және DOCX дайын өтініштер'},
  {route: '/calculators', titleRu: 'Правовые калькуляторы', titleKk: 'Құқықтық калькуляторлар', subRu: 'Расчёт по МРП 2026', subKk: '2026 АЕК бойынша есептеу'},
  {route: '/map', titleRu: 'Карта бесплатной помощи', titleKk: 'Тегін көмек картасы', subRu: 'ЦОНы и коллегии адвокатов', subKk: 'ХҚКО және адвокаттар алқасы'},
  {route: '/academy', titleRu: 'Правовой паспорт и Академия', titleKk: 'Құқықтық паспорт және Академия', subRu: 'Уроки и сертификат A5 PDF', subKk: 'Сабақтар және A5 PDF сертификат'},
  {route: '/sos', titleRu: 'SOS — экстренная памятка', titleKk: 'SOS — шұғыл жадынама', subRu: 'Права при задержании', subKk: 'Ұсталған кездегі құқықтар'},
  {route: '/profile/lawyers', titleRu: 'Каталог юристов', titleKk: 'Заңгерлер каталогы', subRu: 'Проверенные специалисты (18+)', subKk: 'Тексерілген мамандар (18+)'},
  {route: '/faq', titleRu: 'Частые вопросы (FAQ)', titleKk: 'Жиі қойылатын сұрақтар', subRu: 'Помощь по платформе', subKk: 'Платформа бойынша көмек'},
];

export function GlobalSearchModal({open, onClose, onNavigate}: GlobalSearchModalProps) {
  const {language} = useI18n();
  const isKk = language === 'kk';
  const [query, setQuery] = useState('');
  const [articles, setArticles] = useState<KnowledgeArticleData[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIdx(0);
    setTimeout(() => inputRef.current?.focus(), 40);

    if (articles.length === 0) {
      apiFetch<{articles: KnowledgeArticleData[]}>('/api/constitution')
        .then((res) => setArticles(res.articles))
        .catch(() => {});
    }
  }, [open, articles.length]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();

    const pageItems: SearchResultItem[] = STATIC_PAGES.filter((p) =>
      !q ? true : `${p.titleRu} ${p.titleKk} ${p.subRu} ${p.subKk}`.toLowerCase().includes(q)
    ).map((p) => ({
      id: `page-${p.route}`,
      group: 'page',
      title: isKk ? p.titleKk : p.titleRu,
      subtitle: isKk ? p.subKk : p.subRu,
      route: p.route,
    }));

    const sitItems: SearchResultItem[] = LIFE_SITUATIONS.filter((s) =>
      !q ? true : `${s.category} ${s.titleRu} ${s.titleKk} ${s.summaryRu} ${s.summaryKk}`.toLowerCase().includes(q)
    ).map((s) => ({
      id: `sit-${s.slug}`,
      group: 'situation',
      title: isKk ? s.titleKk : s.titleRu,
      subtitle: localizeLegalCategory(s.category, isKk),
      route: `/situations/${s.slug}` as AppRoute,
    }));

    const artItems: SearchResultItem[] = articles
      .filter((a) =>
        !q
          ? a.actCode === 'CONSTITUTION_RK'
          : `${a.articleNum} ${a.actNameRu} ${a.actNameKk} ${a.titleRu} ${a.titleKk} ${a.simpleRu} ${a.simpleKk}`
              .toLowerCase()
              .includes(q)
      )
      .slice(0, 6)
      .map((a) => ({
        id: `art-${a.id}`,
        group: 'article',
        title: isKk
          ? `${a.articleNum}-бап. ${a.titleKk}`
          : `Статья ${a.articleNum}. ${a.titleRu}`,
        subtitle: isKk ? a.actNameKk : a.actNameRu,
        route: '/constitution',
      }));

    if (!q) {
      return [...pageItems.slice(0, 4), ...sitItems.slice(0, 4), ...artItems.slice(0, 3)];
    }

    return [...sitItems.slice(0, 4), ...artItems.slice(0, 5), ...pageItems.slice(0, 4)];
  }, [query, articles, isKk]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const handleSelect = (item: SearchResultItem) => {
    onClose();
    onNavigate(item.route);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      handleSelect(results[activeIdx]);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4"
          onKeyDown={handleKeyDown}
        >
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={INTERACTION_TRANSITION}
            className="fixed inset-0 bg-[#14213D]/45 dark:bg-black/65"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            initial={{opacity: 0, y: -12, scale: 0.98}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: -8, scale: 0.98}}
            transition={{duration: 0.2, ease: MOTION_EASE}}
            role="dialog"
            aria-modal="true"
            aria-label={isKk ? 'Жылдам іздеу' : 'Быстрый поиск'}
            className="relative z-10 w-full max-w-xl bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12 rounded-2xl shadow-[0_16px_48px_rgba(20,33,61,0.16)] overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#14213D]/10 dark:border-white/10">
              <Search className="w-5 h-5 text-[#B8860B] shrink-0" strokeWidth={1.5} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isKk
                    ? 'Жағдай, Конституция бабы немесе бөлімді іздеу...'
                    : 'Поиск ситуации, статьи Конституции или раздела...'
                }
                className="flex-1 bg-transparent text-base text-[#14213D] dark:text-[#F3F4F6] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-[#14213D]/10 dark:hover:bg-white/10 cursor-pointer"
                aria-label={isKk ? 'Жабу' : 'Закрыть'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1">
              {results.length === 0 ? (
                <p className="p-6 text-center text-sm text-[#14213D]/65 dark:text-[#F3F4F6]/65">
                  {isKk ? 'Ештеңе табылмады.' : 'Ничего не найдено по вашему запросу.'}
                </p>
              ) : (
                results.map((item, idx) => {
                  const Icon =
                    item.group === 'article' ? BookOpen : item.group === 'situation' ? FileText : Compass;
                  const active = idx === activeIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => handleSelect(item)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-colors min-h-[44px] ${
                        active
                          ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]'
                          : 'hover:bg-[#F7F8FA] dark:hover:bg-[#0F1623]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-[#F5B301] dark:text-[#14213D]' : 'text-[#B8860B]'
                          }`}
                          strokeWidth={1.5}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">{item.title}</div>
                          <div className={`text-xs truncate ${active ? 'opacity-80' : 'opacity-65'}`}>
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 shrink-0 opacity-60" />
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-4 py-2 border-t border-[#14213D]/10 dark:border-white/10 bg-[#F7F8FA] dark:bg-[#0F1623] flex items-center justify-between text-[11px] tabular-nums text-[#14213D]/65 dark:text-[#F3F4F6]/65">
              <span>↑ ↓ · Enter</span>
              <span>Ctrl+K / Esc</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
