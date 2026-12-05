import {useMemo, useState} from 'react';
import {ArrowLeft, ArrowRight, CheckSquare, FileDown, MessageSquare, Scale, ShieldCheck} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiDownloadFile} from '../lib/api.ts';
import {localizeLegalCategory} from '../shared/categories.ts';
import {LIFE_SITUATIONS} from '../shared/situationsSeed.ts';
import {LEGAL_TEMPLATES} from '../shared/templatesSeed.ts';
import type {AppRoute} from '../components/Header.tsx';
import {ReadingProgressBar} from '../components/ReadingProgressBar.tsx';
import {SituationIcon} from '../components/SituationIcon.tsx';
import {LegalBackdrop} from '../components/LegalBackdrop.tsx';

interface SituationsPageProps {
  currentPath: string;
  onNavigate: (path: AppRoute) => void;
}

export function SituationsPage({currentPath, onNavigate}: SituationsPageProps) {
  const {language} = useI18n();
  const {user} = useAuth();
  const isKk = language === 'kk';
  const isMinor = Boolean(user?.isMinor);

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [downloading, setDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const slug = currentPath.startsWith('/situations/')
    ? currentPath.replace('/situations/', '').trim()
    : '';

  const activeSituation = useMemo(
    () => LIFE_SITUATIONS.find((s) => s.slug === slug) || null,
    [slug]
  );

  const categories = useMemo(() => {
    const set = new Set(LIFE_SITUATIONS.map((s) => s.category));
    return ['ALL', ...Array.from(set)];
  }, []);

  const filteredList = useMemo(() => {
    if (categoryFilter === 'ALL') return LIFE_SITUATIONS;
    return LIFE_SITUATIONS.filter((s) => s.category === categoryFilter);
  }, [categoryFilter]);

  const askBot = (prompt: string) => {
    try {
      localStorage.setItem('zakon_bot_prefill', JSON.stringify({prompt, mode: 'DEFEND'}));
    } catch {
      // ignore
    }
    onNavigate('/bot');
  };

  const downloadLinkedTemplate = async (templateId: string, format: 'pdf' | 'docx') => {
    const tpl = LEGAL_TEMPLATES.find((item) => item.id === templateId);
    if (!tpl) return;
    if (isMinor && !tpl.isParentSafe) {
      setErrorMsg(
        isKk
          ? 'Кәмелетке толмаған пайдаланушыларға бұл процессуалдық үлгіні жүктеу шектелген.'
          : 'Для пользователей младше 18 лет экспорт процессуальных заявлений ограничен.'
      );
      return;
    }
    setErrorMsg(null);
    setDownloading(true);
    try {
      await apiDownloadFile(
        '/api/documents/export-preview',
        {
          format,
          language,
          draft: {
            type: tpl.draft.type,
            title: isKk ? tpl.titleKk : tpl.titleRu,
            recipient: tpl.draft.recipient,
            sender: user ? `${user.lastName} ${user.firstName}` : tpl.draft.sender,
            facts: tpl.draft.facts,
            legalBasis: tpl.draft.legalBasis,
            request: tpl.draft.request,
            attachments: tpl.draft.attachments,
            isParentAppeal: Boolean(tpl.isParentSafe),
          },
        },
        `${tpl.id}.${format}`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isKk
          ? 'Құжатты жүктеу қатесі'
          : 'Ошибка экспорта'
      );
    } finally {
      setDownloading(false);
    }
  };

  if (activeSituation) {
    const linkedTemplate = LEGAL_TEMPLATES.find((item) => item.id === activeSituation.templateId);
    const steps = isKk ? activeSituation.stepsKk : activeSituation.stepsRu;
    const laws = activeSituation.laws;
    const botPrompt = isKk ? activeSituation.botPromptKk : activeSituation.botPromptRu;

    return (
      <>
        <ReadingProgressBar />
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        <button
          type="button"
          onClick={() => onNavigate('/situations')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline cursor-pointer min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          <span>{isKk ? 'Барлық 12 жағдайға оралу' : 'Ко всем 12 ситуациям'}</span>
        </button>

        {/* Section 1: Situation Hero */}
        <section className="relative overflow-hidden bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <SituationIcon slug={activeSituation.slug} className="w-10 h-10 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#B8860B]">
              {localizeLegalCategory(activeSituation.category, isKk)}
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-[-0.01em]">
            {isKk ? activeSituation.titleKk : activeSituation.titleRu}
          </h1>
          <p className="text-base text-[#14213D]/80 dark:text-[#F3F4F6]/80 leading-relaxed">
            {isKk ? activeSituation.summaryKk : activeSituation.summaryRu}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => askBot(botPrompt)}
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-sm font-semibold cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
              <span>{isKk ? 'Осы жағдай бойынша боттан сұрау' : 'Разобрать с ИИ-ботом'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/templates')}
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 text-sm font-semibold cursor-pointer"
            >
              <span>{isKk ? 'Барлық үлгілерді ашу' : 'Библиотека шаблонов'}</span>
            </button>
          </div>
        </section>

        {/* Section 2: Step-by-Step Checklist */}
        <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-4">
          <h2 className="text-xl font-bold tracking-[-0.01em] flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-[#B8860B]" strokeWidth={1.5} />
            <span>{isKk ? 'Қадамдық іс-әрекет алгоритмі' : 'Пошаговый алгоритм действий'}</span>
          </h2>
          <ol className="space-y-3">
            {steps.map((st, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/10 dark:border-white/10"
              >
                <span className="w-7 h-7 rounded-lg bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-bold tabular-nums inline-flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="text-sm leading-relaxed">{st}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Section 3: Applicable RK Laws */}
        <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-3">
          <h2 className="text-xl font-bold tracking-[-0.01em] flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#1D4ED8] dark:text-[#93C5FD]" strokeWidth={1.5} />
            <span>{isKk ? 'Қолданылатын ҚР заңдары' : 'Применимые законы Республики Казахстан'}</span>
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {laws.map((law, i) => (
              <a
                key={i}
                href={law.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/12 dark:border-white/12 text-sm font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline max-w-full break-words"
              >
                {law.act} — {law.article}
              </a>
            ))}
          </div>
        </section>

        {/* Section 4: Linked Document Template Download */}
        {linkedTemplate && (
          <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold uppercase text-[#B8860B]">
                  {isKk ? 'Байланысты құжат үлгісі' : 'Готовый бланк по ситуации'}
                </div>
                <h2 className="text-xl font-bold tracking-[-0.01em] mt-0.5">
                  {isKk ? linkedTemplate.titleKk : linkedTemplate.titleRu}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => void downloadLinkedTemplate(linkedTemplate.id, 'pdf')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <FileDown className="w-4 h-4" strokeWidth={1.5} />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => void downloadLinkedTemplate(linkedTemplate.id, 'docx')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <FileDown className="w-4 h-4" strokeWidth={1.5} />
                  <span>DOCX</span>
                </button>
              </div>
            </div>
            {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}
          </section>
        )}
      </div>
      </>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      <section className="relative overflow-hidden rounded-2xl border border-[#14213D]/10 dark:border-white/10 p-6 sm:p-8 space-y-3">
        <LegalBackdrop watermarkText="§" showColonnade={false} showBottomOrnament={false} />
        <div className="relative z-10 space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.01em]">
            {isKk ? '12 өмірлік құқықтық жағдай' : '12 жизненных ситуаций'}
          </h1>
          <p className="text-sm sm:text-base text-[#14213D]/75 dark:text-[#F3F4F6]/75 max-w-3xl">
            {isKk
              ? 'Еңбек дауларынан бастап тұрғын үй, несие, алимент, ЖКО және кибералаяқтыққа дейін — нақты қадамдар мен дайын өтініш үлгілері.'
              : 'Практические инструкции на каждый день по законодательству РК: от трудовых споров и возврата товара до ДТП, алиментов и кибермошенничества.'}
          </p>

          <div className="flex flex-wrap gap-2 pt-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]'
                    : 'bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12'
                }`}
              >
                {cat === 'ALL' ? (isKk ? 'Барлық санаттар' : 'Все категории') : localizeLegalCategory(cat, isKk)}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredList.map((sit) => (
          <article
            key={sit.slug}
            className="relative overflow-hidden group bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 flex flex-col justify-between gap-4 shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(20,33,61,0.1)]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-3 bottom-3 w-[2px] rounded-r bg-[#B8860B] opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            />
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <SituationIcon slug={sit.slug} className="w-8 h-8 shrink-0" />
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#B8860B] text-right">
                  {localizeLegalCategory(sit.category, isKk)}
                </div>
              </div>
              <h2 className="text-lg font-bold tracking-[-0.01em] leading-snug">{isKk ? sit.titleKk : sit.titleRu}</h2>
              <p className="text-xs sm:text-sm text-[#14213D]/75 dark:text-[#F3F4F6]/75 leading-relaxed">
                {isKk ? sit.summaryKk : sit.summaryRu}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#14213D]/10 dark:border-white/10">
              <button
                type="button"
                onClick={() => onNavigate(`/situations/${sit.slug}`)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline cursor-pointer"
              >
                <span>{isKk ? 'Қадамдық жоспар' : 'Открыть инструкцию'}</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => askBot(isKk ? sit.botPromptKk : sit.botPromptRu)}
                className="text-xs font-semibold text-[#B8860B] hover:underline cursor-pointer"
              >
                {isKk ? 'Бот →' : 'ИИ-бот →'}
              </button>
            </div>
          </article>
        ))}
      </section>

      <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 text-[#B8860B]" strokeWidth={1.5} />
          <p className="text-sm font-semibold">
            {isKk
              ? 'Өз жағдайыңыз тізімде жоқ па? ИИ-ботқа еркін түрде жазыңыз.'
              : 'Не нашли свою ситуацию в каталоге? Опишите её ИИ-боту в свободной форме.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/bot')}
          className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
        >
          {isKk ? 'ЖИ-ботты ашу' : 'Открыть ИИ-бота'}
        </button>
      </section>
    </div>
  );
}
