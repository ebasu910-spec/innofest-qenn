import {useEffect, useMemo, useState} from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  MessageSquare,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiFetch} from '../lib/api.ts';
import type {KnowledgeArticleData} from '../shared/types.ts';
import type {AppRoute} from '../components/Header.tsx';
import {ReadingProgressBar} from '../components/ReadingProgressBar.tsx';
import {LegalBackdrop} from '../components/LegalBackdrop.tsx';
import {VerifiedSealStamp} from '../components/VerifiedSealStamp.tsx';
import {EmptyStateIllustration} from '../components/EmptyStateIllustration.tsx';

interface ConstitutionPageProps {
  onNavigate: (path: AppRoute) => void;
}

export function ConstitutionPage({onNavigate}: ConstitutionPageProps) {
  const {language} = useI18n();
  const {user} = useAuth();
  const isKk = language === 'kk';

  const [articles, setArticles] = useState<KnowledgeArticleData[]>([]);
  const [articleOfDay, setArticleOfDay] = useState<KnowledgeArticleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actFilter, setActFilter] = useState<'ALL' | 'CONSTITUTION_RK' | 'CODES'>('ALL');
  const [simpleMode, setSimpleMode] = useState(false);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const loadArticles = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        articles: KnowledgeArticleData[];
        articleOfDay: KnowledgeArticleData | null;
      }>('/api/constitution');
      setArticles(res.articles);
      setArticleOfDay(res.articleOfDay);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadArticles();
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const sections = useMemo(() => {
    const map = new Map<string, {num: string; title: string; count: number}>();
    for (const a of articles) {
      if (a.actCode === 'CONSTITUTION_RK') {
        const key = a.sectionNum;
        const curr = map.get(key);
        map.set(key, {
          num: key,
          title: isKk ? a.sectionTitleKk : a.sectionTitleRu,
          count: (curr?.count || 0) + 1,
        });
      }
    }
    return Array.from(map.values());
  }, [articles, isKk]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      if (actFilter === 'CONSTITUTION_RK' && a.actCode !== 'CONSTITUTION_RK') return false;
      if (actFilter === 'CODES' && a.actCode === 'CONSTITUTION_RK') return false;
      if (bookmarkedOnly && !a.bookmarked) return false;
      if (!q) return true;
      return [
        a.actNameRu,
        a.actNameKk,
        a.articleNum,
        a.titleRu,
        a.titleKk,
        a.textRu,
        a.textKk,
        a.simpleRu,
        a.simpleKk,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [articles, actFilter, bookmarkedOnly, search]);

  const toggleBookmark = async (id: string) => {
    if (!user) {
      setNotice(isKk ? 'Бетбелгіге сақтау үшін аккаунтқа кіріңіз' : 'Войдите в аккаунт, чтобы сохранять закладки');
      return;
    }
    try {
      const res = await apiFetch<{bookmarked: boolean}>(`/api/constitution/${id}/bookmark`, {method: 'POST'});
      setArticles((prev) => prev.map((a) => (a.id === id ? {...a, bookmarked: res.bookmarked} : a)));
    } catch {
      // ignore
    }
  };

  const markRead = async (id: string) => {
    if (!user) {
      setNotice(isKk ? 'XP алу үшін аккаунтқа кіріңіз' : 'Войдите в аккаунт, чтобы получать баллы Правового паспорта');
      return;
    }
    try {
      await apiFetch(`/api/constitution/${id}/read`, {method: 'POST'});
      setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setNotice(isKk ? '+15 XP Құқықтық паспортыңызға қосылды!' : '+15 XP начислено в ваш Правовой паспорт!');
    } catch {
      // ignore
    }
  };

  const toggleSpeak = (art: KnowledgeArticleData) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingId === art.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const content = simpleMode ? (isKk ? art.simpleKk : art.simpleRu) : isKk ? art.textKk : art.textRu;
    const utter = new SpeechSynthesisUtterance(
      `${isKk ? art.titleKk : art.titleRu}. ${content}`
    );
    utter.lang = isKk ? 'kk-KZ' : 'ru-RU';
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(art.id);
    window.speechSynthesis.speak(utter);
  };

  const askBotAboutArticle = (art: KnowledgeArticleData) => {
    const prompt = isKk
      ? `${art.actNameKk}, ${art.articleNum}-бап («${art.titleKk}») өмірде қалай қолданылады?`
      : `Объясни, как на практике применяется ${art.actNameRu}, статья ${art.articleNum} («${art.titleRu}»)?`;
    try {
      localStorage.setItem('zakon_bot_prefill', JSON.stringify({prompt, mode: 'LEARN'}));
    } catch {
      // ignore
    }
    onNavigate('/bot');
  };

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <>
      <ReadingProgressBar />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Section 1: Header & Hero Controls */}
      <section className="space-y-4">
        <div className="relative overflow-hidden rounded-2xl border border-[#14213D]/10 dark:border-white/10 p-6 sm:p-8">
          <LegalBackdrop
            watermarkText={articleOfDay ? `ст. ${articleOfDay.articleNum}` : 'ст. 1'}
            showColonnade={false}
            showBottomOrnament={false}
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.01em]">
                {isKk ? 'ҚР Конституциясы және кодекстері' : 'Конституция РК и базовые кодексы'}
              </h1>
              <p className="text-sm sm:text-base text-[#14213D]/75 dark:text-[#F3F4F6]/75 max-w-3xl">
                {isKk
                  ? 'Негізгі заңның баптарын зерттеңіз, қарапайым түсіндірме мен ресми «Әділет» сілтемелерін алыңыз.'
                  : 'Изучайте ключевые нормы Конституции и кодексов Казахстана, переключайтесь между редакцией и простым языком и озвучивайте статьи.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/academy')}
              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#F5B301] hover:bg-[#e5a800] text-[#14213D] text-xs font-semibold cursor-pointer"
            >
              {isKk ? 'Менің Құқықтық паспортым →' : 'Открыть Правовой паспорт →'}
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-[#14213D]/45 dark:text-white/45 absolute left-3 top-3.5" strokeWidth={1.5} />
            <input
              data-global-search="1"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isKk ? 'Іздеу (мысалы: 24-бап, еңбек, мүлік)...' : 'Поиск по статье или слову (клавиша /)...'}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActFilter('ALL')}
              className={`px-3.5 py-2 min-h-[44px] rounded-xl cursor-pointer ${
                actFilter === 'ALL'
                  ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]'
                  : 'bg-[#F7F8FA] dark:bg-[#0F1623]'
              }`}
            >
              {isKk ? 'Барлығы' : 'Все нормы'}
            </button>
            <button
              type="button"
              onClick={() => setActFilter('CONSTITUTION_RK')}
              className={`px-3.5 py-2 min-h-[44px] rounded-xl cursor-pointer ${
                actFilter === 'CONSTITUTION_RK'
                  ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]'
                  : 'bg-[#F7F8FA] dark:bg-[#0F1623]'
              }`}
            >
              {isKk ? 'Конституция' : 'Конституция'}
            </button>
            <button
              type="button"
              onClick={() => setActFilter('CODES')}
              className={`px-3.5 py-2 min-h-[44px] rounded-xl cursor-pointer ${
                actFilter === 'CODES'
                  ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]'
                  : 'bg-[#F7F8FA] dark:bg-[#0F1623]'
              }`}
            >
              {isKk ? 'Кодекстер' : 'Кодексы РК'}
            </button>

            <button
              type="button"
              onClick={() => setSimpleMode((p) => !p)}
              className={`px-3.5 py-2 min-h-[44px] rounded-xl border cursor-pointer ${
                simpleMode
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'border-[#14213D]/15 dark:border-white/15'
              }`}
            >
              {simpleMode
                ? (isKk ? 'Режим: Қарапайым тіл' : 'Режим: Простыми словами')
                : (isKk ? 'Қарапайым тілге ауысу' : 'Включить «Простыми словами»')}
            </button>

            <button
              type="button"
              onClick={() => setBookmarkedOnly((p) => !p)}
              className={`inline-flex items-center gap-1 px-3.5 py-2 min-h-[44px] rounded-xl border cursor-pointer ${
                bookmarkedOnly
                  ? 'bg-[#B8860B] text-white border-[#B8860B]'
                  : 'border-[#14213D]/15 dark:border-white/15'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{isKk ? 'Таңдаулы' : 'Закладки'}</span>
            </button>
          </div>
        </div>

        {notice && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/40 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            {notice}
          </div>
        )}
      </section>

      {/* Section 2: Article of the Day (Document Fragment) */}
      {articleOfDay && (
        <section className="relative overflow-hidden bg-[#FFFDF7] dark:bg-[#1A2334] text-[#14213D] dark:text-[#F3F4F6] rounded-2xl border border-[#B8860B]/40 dark:border-[#F5B301]/35 p-6 sm:p-7 space-y-3 shadow-[0_8px_28px_rgba(20,33,61,0.06)] dark:shadow-none">
          {/* Archival corner article watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute -right-2 -bottom-6 font-serif font-bold text-[120px] leading-none text-[#B8860B]/[0.07] dark:text-[#F5B301]/[0.07]"
          >
            {articleOfDay.articleNum}
          </div>
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B8860B] dark:text-[#F5B301]">
              <Sparkles className="w-4 h-4" />
              <span>{isKk ? 'Бүгінгі күннің бабы' : 'Статья дня'}</span>
            </div>
            <VerifiedSealStamp size="sm" />
          </div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <h2 className="text-xl font-bold tracking-[-0.01em]">
                {isKk
                  ? `${articleOfDay.actNameKk}, ${articleOfDay.articleNum}-бап — ${articleOfDay.titleKk}`
                  : `${articleOfDay.actNameRu}, статья ${articleOfDay.articleNum} — ${articleOfDay.titleRu}`}
              </h2>
              <p className="text-sm text-[#14213D]/80 dark:text-[#F3F4F6]/80 leading-relaxed">
                {isKk ? articleOfDay.simpleKk : articleOfDay.simpleRu}
              </p>
            </div>
            <button
              type="button"
              onClick={() => askBotAboutArticle(articleOfDay)}
              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold shrink-0 cursor-pointer hover:opacity-95"
            >
              {isKk ? 'Боттан сұрау' : 'Спросить ИИ-бота'}
            </button>
          </div>
        </section>
      )}

      {/* Section 3: Main Explorer (TOC Sidebar + Articles Feed) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5 space-y-4 lg:sticky lg:top-20">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#B8860B]">
            {isKk ? 'Конституция бөлімдері' : 'Оглавление Конституции РК'}
          </h2>
          <div className="space-y-1.5">
            {sections.map((sec) => (
              <button
                key={sec.num}
                type="button"
                onClick={() => {
                  setActFilter('CONSTITUTION_RK');
                  setSearch('');
                }}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F7F8FA] dark:hover:bg-[#0F1623] text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer"
              >
                <span>
                  {sec.num}. {sec.title}
                </span>
                <span className="tabular-nums text-[#B8860B] font-semibold">{sec.count}</span>
              </button>
            ))}
          </div>
          <div className="pt-3 border-t border-[#14213D]/10 dark:border-white/10 text-xs text-[#14213D]/70 dark:text-[#F3F4F6]/70">
            {isKk
              ? 'Барлық нормалар ИПС «Әділет» ресми дереккөзіне сілтеме жасайды.'
              : 'Все карточки содержат прямые ссылки на официальную базу ИПС «Әділет».'}
          </div>
        </aside>

        <div className="lg:col-span-8 space-y-4">
          {loading ? (
            <div className="h-48 rounded-2xl bg-white dark:bg-[#161F30] skeleton-shimmer" />
          ) : filtered.length === 0 ? (
            <EmptyStateIllustration
              title={isKk ? 'Сұрау бойынша баптар табылмады' : 'Статьи по заданному фильтру не найдены'}
              description={
                isKk
                  ? 'Басқа кілт сөз енгізіңіз немесе сүзгіні тазалаңыз.'
                  : 'Попробуйте изменить запрос или сбросить активный фильтр.'
              }
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setActFilter('ALL');
                    setBookmarkedOnly(false);
                  }}
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
                >
                  {isKk ? 'Сүзгіні тазалау' : 'Сбросить фильтр'}
                </button>
              }
            />
          ) : (
            filtered.map((art) => {
              const isExpanded = expandedIds.includes(art.id);
              const headingLabel = isKk
                ? `${art.articleNum}-бап. ${art.titleKk}`
                : `Статья ${art.articleNum}. ${art.titleRu}`;
              return (
                <article
                  key={art.id}
                  className="relative overflow-hidden group bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 space-y-3.5 shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(20,33,61,0.09)]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-3 bottom-3 w-[2px] rounded-r bg-[#B8860B] opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  />
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#B8860B]">
                        {isKk ? art.actNameKk : art.actNameRu}
                      </div>
                      <h3 className="text-lg font-bold tracking-[-0.01em]">{headingLabel}</h3>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleSpeak(art)}
                        title={isKk ? 'Дауыстап оқу' : 'Озвучить статью'}
                        className="p-2 rounded-xl border border-[#14213D]/12 dark:border-white/12 hover:bg-[#F7F8FA] dark:hover:bg-[#0F1623] cursor-pointer"
                      >
                        {speakingId === art.id ? <VolumeX className="w-4 h-4 text-red-600" strokeWidth={1.5} /> : <Volume2 className="w-4 h-4" strokeWidth={1.5} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleBookmark(art.id)}
                        title={isKk ? 'Бетбелгі' : 'В закладки'}
                        className={`p-2 rounded-xl border cursor-pointer ${
                          art.bookmarked
                            ? 'bg-[#B8860B] text-white border-[#B8860B]'
                            : 'border-[#14213D]/12 dark:border-white/12'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>

                  <p className="text-base leading-[1.6] max-w-[65ch] text-[#14213D]/90 dark:text-[#F3F4F6]/90">
                    {isKk ? art.simpleKk : art.simpleRu}
                  </p>

                  {(!simpleMode && (isExpanded || false)) && (
                    <div className="text-base leading-[1.6] max-w-[65ch] text-[#14213D]/85 dark:text-[#F3F4F6]/85 bg-[#F7F8FA] dark:bg-[#0F1623] rounded-xl p-4 border border-[#14213D]/10 dark:border-white/10">
                      {isKk ? art.textKk : art.textRu}
                    </div>
                  )}

                  {!simpleMode && (
                    <button
                      type="button"
                      onClick={() => toggleExpanded(art.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline cursor-pointer"
                    >
                      <span>
                        {isExpanded
                          ? (isKk ? 'Ресми мәтінді жасыру' : 'Свернуть текст статьи')
                          : (isKk ? 'Толық оқу' : 'Читать полностью')}
                      </span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                  )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={art.adiletUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline"
                    >
                      <span>adilet.zan.kz</span>
                      <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                    </a>
                    <button
                      type="button"
                      onClick={() => void markRead(art.id)}
                      className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                        readIds.includes(art.id) ? 'text-emerald-600' : 'text-[#14213D]/70 dark:text-[#F3F4F6]/70 hover:text-emerald-600'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{readIds.includes(art.id) ? (isKk ? 'Оқылды (+15 XP)' : 'Прочитано (+15 XP)') : (isKk ? 'Оқыдым (+15 XP)' : 'Отметить прочитанной (+15 XP)')}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => askBotAboutArticle(art)}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#B8860B] hover:underline cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>{isKk ? 'Боттан сұрау' : 'Спросить бота об этой статье'}</span>
                  </button>
                </div>
              </article>
              );
            })
          )}
        </div>
      </section>

      {/* Section 4: Next Actions */}
      <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BookOpen className="w-6 h-6 text-[#B8860B]" strokeWidth={1.5} />
          <div>
            <div className="font-bold text-sm">
              {isKk ? 'Білгеніңізді тәжірибеде тексеріңіз' : 'Закрепите знания и получите Правовой паспорт'}
            </div>
            <div className="text-xs text-[#14213D]/70 dark:text-[#F3F4F6]/70">
              {isKk ? 'Академияда 4 сабақ және PDF сертификат бар' : 'Мини-уроки, квизы и скачиваемый PDF-сертификат в Академии'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/academy')}
          className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
        >
          {isKk ? 'Академияға өту' : 'Перейти в Академию'}
        </button>
      </section>
      </div>
    </>
  );
}
