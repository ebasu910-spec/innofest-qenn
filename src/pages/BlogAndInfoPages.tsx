import {useMemo, useState} from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  Mail,
  MessageSquare,
  Phone,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {BRAND_CONFIG} from '../lib/brand.config.ts';
import {BLOG_ARTICLES, FAQ_ITEMS} from '../shared/academyAndMapSeed.ts';
import {
  calculateSubscriptionPrice,
  PRIVATE_LAWYER_PLANS,
  resolveCompanyTierByLawyerCount,
} from '../shared/pricing.config.ts';
import {ThemisScalesSvg} from '../components/ThemisScalesSvg.tsx';
import type {AppRoute} from '../components/Header.tsx';
import {ReadingProgressBar} from '../components/ReadingProgressBar.tsx';

interface InfoPageProps {
  currentPath: string;
  onNavigate: (path: AppRoute) => void;
}

export function BlogAndInfoPages({currentPath, onNavigate}: InfoPageProps) {
  const {language} = useI18n();
  const isKk = language === 'kk';

  // Interactive pricing calculator state
  const [pricingType, setPricingType] = useState<'PRIVATE_LAWYER' | 'LAW_COMPANY'>('LAW_COMPANY');
  const [period, setPeriod] = useState<'MONTHLY' | 'YEARLY'>('YEARLY');
  const [teamSize, setTeamSize] = useState(10);

  // FAQ accordion state
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Selected blog article
  const [selectedBlogId, setSelectedBlogId] = useState<string>(BLOG_ARTICLES[0].id);

  // Contact form state
  const [contactSent, setContactSent] = useState(false);

  const computedPlan = useMemo(() => {
    const tier = resolveCompanyTierByLawyerCount(teamSize);
    return calculateSubscriptionPrice({
      targetType: pricingType,
      period,
      seatsTier: tier,
    });
  }, [pricingType, period, teamSize]);

  if (currentPath === '/blog') {
    const activePost = BLOG_ARTICLES.find((b) => b.id === selectedBlogId) || BLOG_ARTICLES[0];
    return (
      <>
        <ReadingProgressBar />
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        <section className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.01em]">
            {isKk ? 'Құқықтық блог және талдаулар' : 'Правовой блог и разборы законов РК'}
          </h1>
          <p className="text-sm sm:text-base text-[#14213D]/75 dark:text-[#F3F4F6]/75 max-w-3xl">
            {isKk
              ? 'Қарапайым тілде жазылған өзекті құқықтық мақалалар.'
              : 'Понятные разборы изменений законодательства, практики АППК и защиты прав граждан.'}
          </p>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            {BLOG_ARTICLES.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => setSelectedBlogId(post.id)}
                className={`w-full text-left p-5 rounded-2xl border cursor-pointer space-y-1.5 ${
                  activePost.id === post.id
                    ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] border-[#14213D] dark:border-[#F5B301]'
                    : 'bg-white dark:bg-[#161F30] border-[#14213D]/10 dark:border-white/10 hover:border-[#B8860B]'
                }`}
              >
                <div className="text-[11px] font-semibold tabular-nums opacity-75">
                  {isKk ? post.tagKk : post.tagRu} · {post.date}
                </div>
                <h2 className="text-base font-bold tracking-[-0.01em] leading-snug">{isKk ? post.titleKk : post.titleRu}</h2>
                <p className="text-xs opacity-80">{isKk ? post.excerptKk : post.excerptRu}</p>
              </button>
            ))}
          </div>

          <article className="lg:col-span-7 bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between text-xs font-bold tabular-nums text-[#B8860B]">
              <span>{isKk ? activePost.tagKk : activePost.tagRu}</span>
              <span>{activePost.readMinutes} мин</span>
            </div>
            <h2 className="text-2xl font-bold tracking-[-0.01em]">{isKk ? activePost.titleKk : activePost.titleRu}</h2>
            <p className="text-base leading-[1.6] max-w-[65ch] text-[#14213D]/85 dark:text-[#F3F4F6]/85">
              {isKk ? activePost.bodyKk : activePost.bodyRu}
            </p>
            <div className="pt-4 border-t border-[#14213D]/10 dark:border-white/10 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/bot')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
                <span>{isKk ? 'Боттан сұрау' : 'Задать вопрос по теме боту'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/templates')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 text-xs font-semibold cursor-pointer"
              >
                <span>{isKk ? 'Үлгілерді қарау' : 'Открыть шаблоны документов'}</span>
              </button>
            </div>
          </article>
        </section>
        </div>
      </>
    );
  }

  if (currentPath === '/pricing') {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        <section className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.01em]">
            {isKk ? 'Заңгерлер мен компанияларға арналған тарифтер' : 'Тарифы для юристов и юридических компаний'}
          </h1>
          <p className="text-sm sm:text-base text-[#14213D]/75 dark:text-[#F3F4F6]/75 max-w-3xl">
            {isKk
              ? 'Азаматтар үшін портал 100% тегін. Заңгерлер мен компаниялар тексеруден өткеннен кейін жазылым рәсімдейді.'
              : 'Для граждан все сервисы платформы бесплатны. Подписка открывает верифицированным юристам и фирмам публикацию услуг и ИИ-поиск норм.'}
          </p>
        </section>

        {/* Interactive Calculator */}
        <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase text-[#B8860B]">
                {isKk ? 'Қатысу форматы' : 'Формат практики'}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPricingType('PRIVATE_LAWYER')}
                  className={`flex-1 py-2.5 px-3 min-h-[44px] rounded-xl text-xs font-semibold border cursor-pointer ${
                    pricingType === 'PRIVATE_LAWYER'
                      ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] border-transparent'
                      : 'border-[#14213D]/15 dark:border-white/15'
                  }`}
                >
                  {isKk ? 'Жеке заңгер' : 'Частный юрист'}
                </button>
                <button
                  type="button"
                  onClick={() => setPricingType('LAW_COMPANY')}
                  className={`flex-1 py-2.5 px-3 min-h-[44px] rounded-xl text-xs font-semibold border cursor-pointer ${
                    pricingType === 'LAW_COMPANY'
                      ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] border-transparent'
                      : 'border-[#14213D]/15 dark:border-white/15'
                  }`}
                >
                  {isKk ? 'Компания' : 'Компания'}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase text-[#B8860B]">
                {isKk ? 'Төлем кезеңі' : 'Период оплаты'}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPeriod('MONTHLY')}
                  className={`flex-1 py-2.5 px-3 min-h-[44px] rounded-xl text-xs font-semibold border cursor-pointer ${
                    period === 'MONTHLY'
                      ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] border-transparent'
                      : 'border-[#14213D]/15 dark:border-white/15'
                  }`}
                >
                  {isKk ? 'Ай сайын' : 'Ежемесячно'}
                </button>
                <button
                  type="button"
                  onClick={() => setPeriod('YEARLY')}
                  className={`flex-1 py-2.5 px-3 min-h-[44px] rounded-xl text-xs font-semibold border cursor-pointer ${
                    period === 'YEARLY'
                      ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] border-transparent'
                      : 'border-[#14213D]/15 dark:border-white/15'
                  }`}
                >
                  {isKk ? 'Жылдық (-20%)' : 'Ежегодно (-20%)'}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase text-[#B8860B] tabular-nums">
                {isKk
                  ? `Штаттағы заңгерлер: ${pricingType === 'PRIVATE_LAWYER' ? 1 : teamSize}`
                  : `Юристов в штате: ${pricingType === 'PRIVATE_LAWYER' ? 1 : teamSize}`}
              </div>
              <input
                type="range"
                min={1}
                max={80}
                disabled={pricingType === 'PRIVATE_LAWYER'}
                value={pricingType === 'PRIVATE_LAWYER' ? 1 : teamSize}
                onChange={(e) => setTeamSize(Number(e.target.value))}
                className="w-full accent-[#B8860B]"
              />
            </div>
          </div>

          <div className="p-5 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-[#B8860B] uppercase">
                {isKk ? 'Есептелген құны' : 'Итоговая стоимость'}
              </div>
              <div className="text-3xl font-bold tracking-[-0.01em] mt-1 tabular-nums">
                {computedPlan.priceKzt.toLocaleString(isKk ? 'kk-KZ' : 'ru-RU')} ₸
                <span className="text-sm font-semibold opacity-70 ml-2">
                  / {period === 'YEARLY' ? (isKk ? 'жыл' : 'год') : (isKk ? 'ай' : 'мес')}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/auth')}
              className="px-6 py-3 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-sm font-semibold cursor-pointer"
            >
              {isKk ? 'Тіркелу және рәсімдеу' : 'Перейти к подключению'}
            </button>
          </div>
        </section>

        {/* B2C Free vs B2B Tiers */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-3">
            <h2 className="text-xl font-bold tracking-[-0.01em]">{isKk ? 'Азамат (B2C) — Тегін' : 'Для граждан — Бесплатно (0 ₸)'}</h2>
            <ul className="space-y-2 text-sm">
              {[
                isKk ? 'ЖИ-кеңесші (RU / KK)' : 'ИИ-консультант с RAG по базе РК',
                isKk ? 'Конституция шолғышы мен Паспорт' : 'Конституция РК и Правовой паспорт',
                isKk ? '20 үлгі және 4 калькулятор' : '20 шаблонов (PDF/DOCX) и 4 калькулятора',
                isKk ? '«Менің ісім» таймлайны' : 'Хронология и документы в «Моё дело»',
              ].map((line, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" strokeWidth={1.5} />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-3">
            <h2 className="text-xl font-bold tracking-[-0.01em] tabular-nums">
              {isKk ? 'Жеке заңгер — ' : 'Частный юрист — '}
              {PRIVATE_LAWYER_PLANS.MONTHLY.priceKzt.toLocaleString(isKk ? 'kk-KZ' : 'ru-RU')} ₸ / {isKk ? 'ай' : 'мес'}
            </h2>
            <ul className="space-y-2 text-sm">
              {[
                isKk ? 'Верификацияланған бейін және каталог' : 'Верифицированный профиль и публикация услуг',
                isKk ? 'ЖИ арқылы ҚР нормаларын іздеу' : 'ИИ-поиск по нормам и кодексам РК',
                isKk ? 'Жеке істер есебі және статистика' : 'Приватный учёт судебной практики (аналитика)',
                isKk ? 'Рейтинг бойынша мақсатты клиенттер' : 'Рекомендации гражданам по выигранным делам',
              ].map((line, i) => (
                <li key={i} className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#B8860B]" strokeWidth={1.5} />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    );
  }

  if (currentPath === '/about') {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        <section className="space-y-4">
          <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10">
            <img
              src={BRAND_CONFIG.logoMark}
              alt={BRAND_CONFIG.name}
              className="w-8 h-8 object-contain dark:hidden"
            />
            <img
              src={BRAND_CONFIG.logoMarkDark}
              alt={BRAND_CONFIG.name}
              className="w-8 h-8 object-contain hidden dark:block"
            />
            <div className="leading-tight">
              <div className="text-sm font-bold text-[#14213D] dark:text-[#F3F4F6]">{BRAND_CONFIG.name}</div>
              <div className="text-xs font-medium text-[#244ED4] dark:text-[#93C5FD]">
                {isKk ? BRAND_CONFIG.tagline.kk : BRAND_CONFIG.tagline.ru}
              </div>
            </div>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.01em]">
            {isKk ? `«${BRAND_CONFIG.nameKk}» жобасы туралы` : `О проекте «${BRAND_CONFIG.nameRu}»`}
          </h1>
          <p className="text-base text-[#14213D]/80 dark:text-[#F3F4F6]/80 leading-relaxed max-w-3xl">
            {isKk
              ? 'Миссиямыз — Қазақстандағы әрбір азаматтың өз құқықтарын түсінуіне, сауатты өтініш жазуына және адал заңгер табуына көмектесу.'
              : 'Наша миссия — повысить правовую грамотность и доступ к защите прав в Казахстане: от понятных норм Конституции до готового заявления и проверенного юриста.'}
          </p>
        </section>

        {/* Competitive Differentiation Matrix */}
        <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 overflow-x-auto">
          <h2 className="text-xl font-bold tracking-[-0.01em] mb-4">
            {isKk ? 'Неліктен біздің платформа тиімдірек' : 'Сравнение с альтернативами'}
          </h2>
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#14213D]/15 dark:border-white/15">
                <th className="py-2 pr-4">{isKk ? 'Критерий' : 'Критерий'}</th>
                <th className="py-2 pr-4 text-[#B8860B]">{isKk ? BRAND_CONFIG.nameKk : BRAND_CONFIG.name}</th>
                <th className="py-2 pr-4">{isKk ? 'Қарапайым ChatGPT' : 'Обычный ChatGPT'}</th>
                <th className="py-2 pr-4">eGov / 2GIS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#14213D]/10 dark:divide-white/10">
              <tr>
                <td className="py-2.5 pr-4 font-semibold">{isKk ? 'ҚР нормалар базасы + adilet.zan.kz' : 'База норм РК + adilet.zan.kz'}</td>
                <td className="py-2.5 pr-4 font-semibold text-emerald-700 dark:text-emerald-400">
                  {isKk ? '✓ RAG + баптарға сілтемелер' : '✓ RAG + ссылки на статьи'}
                </td>
                <td className="py-2.5 pr-4 opacity-75">{isKk ? 'Бапты ойдан шығаруы мүмкін' : 'Может выдумать статью'}</td>
                <td className="py-2.5 pr-4 opacity-75">{isKk ? 'Жағдайды талдау жоқ' : 'Нет разбора ситуации'}</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">{isKk ? 'Дайын PDF/DOCX өтініштер' : 'Готовые PDF/DOCX заявления'}</td>
                <td className="py-2.5 pr-4 font-semibold text-emerald-700 dark:text-emerald-400">
                  {isKk ? '✓ 20 үлгі + ЖИ-толтыру' : '✓ 20 шаблонов + ИИ-заполнение'}
                </td>
                <td className="py-2.5 pr-4 opacity-75">{isKk ? 'Тек өңделмеген мәтін' : 'Только сырой текст'}</td>
                <td className="py-2.5 pr-4 opacity-75">{isKk ? 'Конструктор жоқ' : 'Нет конструктора'}</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">{isKk ? 'Кәмелетке толмағандарды қорғау (18 жасқа дейін)' : 'Защита несовершеннолетних (&lt;18)'}</td>
                <td className="py-2.5 pr-4 font-semibold text-emerald-700 dark:text-emerald-400">
                  {isKk ? '✓ Серверлік бұғаттау (403)' : '✓ Серверная блокировка (403)'}
                </td>
                <td className="py-2.5 pr-4 opacity-75">{isKk ? 'Жас шектеуі режимі жоқ' : 'Нет возрастного режима'}</td>
                <td className="py-2.5 pr-4 opacity-75">{isKk ? 'Сүзгі жоқ' : 'Нет фильтра'}</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">{isKk ? 'Заңгерлерді тексеру және істер' : 'Верификация юристов и дела'}</td>
                <td className="py-2.5 pr-4 font-semibold text-emerald-700 dark:text-emerald-400">
                  {isKk ? '✓ Диплом/лицензияны тексеру' : '✓ Проверка диплома/лицензии'}
                </td>
                <td className="py-2.5 pr-4 opacity-75">{isKk ? 'Жоқ' : 'Отсутствует'}</td>
                <td className="py-2.5 pr-4 opacity-75">{isKk ? 'Лицензияны тексермейтін жарнама' : 'Реклама без проверки лицензий'}</td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Roadmap */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              q: 'Q2 2026',
              title: isKk ? 'Пилот және ҚР ЖОО-лары' : 'Пилот и ВУЗы РК',
              text: isKk
                ? 'Астана және Алматы мектептері мен университеттерінде Құқықтық паспортты іске қосу.'
                : 'Запуск Правового паспорта в школах и университетах Астаны и Алматы.',
            },
            {
              q: 'Q3 2026',
              title: isKk ? 'ЭЦҚ және eOtinish API' : 'ЭЦП и eOtinish API',
              text: isKk
                ? 'eGov Mobile-мен интеграция және ЭЦҚ арқылы өтініштерді тікелей жіберу.'
                : 'Интеграция с eGov Mobile и прямая передача обращений через ЭЦП.',
            },
            {
              q: 'Q4 2026',
              title: isKk ? 'Корпоративтік B2B' : 'Корпоративный B2B',
              text: isKk
                ? 'Заң департаменттеріне арналған API және әкімдіктер үшін өтініштер аналитикасы.'
                : 'API для юридических департаментов и аналитика обращений для акиматов.',
            },
          ].map((rm) => (
            <div key={rm.q} className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5 space-y-1.5">
              <div className="text-xs tabular-nums font-bold text-[#B8860B]">{rm.q}</div>
              <h3 className="text-base font-bold">{rm.title}</h3>
              <p className="text-xs sm:text-sm text-[#14213D]/75 dark:text-[#F3F4F6]/75">{rm.text}</p>
            </div>
          ))}
        </section>
      </div>
    );
  }

  if (currentPath === '/faq') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.01em]">FAQ</h1>
        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 min-h-[44px] flex items-center justify-between text-left font-semibold text-sm sm:text-base cursor-pointer"
                >
                  <span>{isKk ? item.qKk : item.qRu}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} strokeWidth={1.5} />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-[#14213D]/80 dark:text-[#F3F4F6]/80 border-t border-[#14213D]/10 dark:border-white/10 pt-3">
                    {isKk ? item.aKk : item.aRu}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (currentPath === '/contacts') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.01em]">{isKk ? 'Байланыс' : 'Контакты и обратная связь'}</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-3 text-sm">
            <h2 className="font-bold text-lg">{isKk ? 'Редакция және қолдау' : 'Служба поддержки'}</h2>
            <p className="inline-flex items-center gap-2"><Mail className="w-4 h-4 text-[#B8860B]" strokeWidth={1.5} /> {BRAND_CONFIG.supportEmail}</p>
            <p className="inline-flex items-center gap-2 tabular-nums"><Phone className="w-4 h-4 text-[#B8860B]" strokeWidth={1.5} /> +7 (7172) 55-00-14 (Астана)</p>
            <p className="inline-flex items-center gap-2"><Building2 className="w-4 h-4 text-[#B8860B]" strokeWidth={1.5} /> {isKk ? 'Астана қ., Мәңгілік Ел даңғ., 55/2' : 'г. Астана, пр. Мангилик Ел, 55/2'}</p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setContactSent(true);
            }}
            className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-3"
          >
            <h2 className="font-bold text-lg">{isKk ? 'Хабарлама жіберу' : 'Написать команде проекта'}</h2>
            <input type="text" required placeholder={isKk ? 'Атыңыз' : 'Ваше имя'} className="w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-sm" />
            <input type="email" required placeholder="Email" className="w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-sm" />
            <textarea rows={3} required placeholder={isKk ? 'Сұрағыңыз немесе ұсынысыңыз' : 'Сообщение'} className="w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-sm" />
            {contactSent && (
              <p className="text-xs font-semibold text-emerald-600">{isKk ? 'Хабарлама жіберілді!' : 'Сообщение зафиксировано!'}</p>
            )}
            <button type="submit" className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer">
              {isKk ? 'Жіберу' : 'Отправить'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (currentPath === '/privacy' || currentPath === '/terms') {
    const isPrivacy = currentPath === '/privacy';
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <h1 className="text-3xl font-bold tracking-[-0.01em]">
          {isPrivacy
            ? (isKk ? 'Дербес деректерді қорғау саясаты' : 'Политика конфиденциальности')
            : (isKk ? 'Пайдаланушы келісімі' : 'Пользовательское соглашение')}
        </h1>
        <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-4 text-sm leading-relaxed">
          <p>
            {isKk
              ? `1. «${BRAND_CONFIG.nameKk}» платформасы пайдаланушылардың дербес деректерін (Аты-жөні, туған күні, телефоны, email) тек «Дербес деректер және оларды қорғау туралы» ҚР Заңы аясында өңдейді.`
              : `1. Платформа «${BRAND_CONFIG.name}» обрабатывает персональные данные пользователей (ФИО, дата рождения, телефон, email) исключительно в рамках Закона РК «О персональных данных и их защите».`}
          </p>
          <p>
            {isKk
              ? '2. 18 жасқа толмаған пайдаланушылар үшін автоматты серверлік қорғау әрекет етеді: коммерциялық заңгерлер жасырылады және оқу мен ата-анаға өтініш жасау пайдасына процессуалдық өтініштерді экспорттау бұғатталады.'
              : '2. Для пользователей младше 18 лет действует автоматическая серверная защита: скрываются коммерческие юристы и блокируется экспорт процессуальных заявлений в пользу обучения и обращений к родителям.'}
          </p>
          <p>
            {isKk
              ? '3. Заңгерлердің құжаттары (дипломдар, лицензиялар, куәліктер) сервердің жалпыға қолжетімді каталогынан тыс сақталады және тек иесі мен модераторға қолжетімді.'
              : '3. Документы юристов (дипломы, лицензии, удостоверения) хранятся вне публичной директории сервера и доступны исключительно владельцу и модератору.'}
          </p>
          <p>
            {isKk
              ? '4. ЖИ-боттың жауаптары анықтамалық-ақпараттық сипатта беріледі, кәсіби заңгерлік кеңес немесе адвокаттық қызмет болып табылмайды. Пайдаланушы жеке кабинетінде аккаунты мен барлық деректерін толық жоя алады.'
              : '4. Ответы ИИ-бота носят справочный информационный характер, не являются юридической консультацией или адвокатской деятельностью. Пользователь может полностью удалить аккаунт и все данные в личном кабинете.'}
          </p>
        </div>
      </div>
    );
  }

  // Custom Scales of Justice 404 Page
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-6">
      <ThemisScalesSvg caption="404" />
      <div className="space-y-2">
        <div className="text-sm tabular-nums font-bold text-[#B8860B]">ERROR 404</div>
        <h1 className="text-3xl font-bold tracking-[-0.01em]">
          {isKk ? 'Бет табылмады' : 'Страница не найдена'}
        </h1>
        <p className="text-sm text-[#14213D]/75 dark:text-[#F3F4F6]/75">
          {isKk
            ? 'Бұл бет жойылған немесе мекенжайы өзгертілген.'
            : 'Возможно, адрес введён с опечаткой или материал перенесён.'}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 px-5 py-3 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
        >
          <span>{isKk ? 'Басты бетке' : 'На главную'}</span>
          <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/constitution')}
          className="inline-flex items-center gap-1.5 px-5 py-3 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 text-xs font-semibold cursor-pointer"
        >
          <BookOpen className="w-4 h-4" strokeWidth={1.5} />
          <span>{isKk ? 'Конституция РК' : 'Конституция РК'}</span>
        </button>
      </div>
    </div>
  );
}
