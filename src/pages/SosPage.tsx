import {useState} from 'react';
import {Check, Copy, MessageSquare, PhoneCall, ShieldAlert} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import type {AppRoute} from '../components/Header.tsx';

interface SosPageProps {
  onNavigate: (path: AppRoute) => void;
}

export function SosPage({onNavigate}: SosPageProps) {
  const {language} = useI18n();
  const isKk = language === 'kk';
  const [copiedSms, setCopiedSms] = useState(false);

  const smsTemplate = isKk
    ? 'ШҰҒЫЛ! Мені (мекенжай немесе бөлімшені көрсетіңіз) маңында полиция тоқтатты/ұстады. Адвокат шақырып, байланыста болыңыз. Конституция 16-бап.'
    : 'СРОЧНО! Меня остановили/задержали сотрудники полиции, адрес/отдел: (укажите место). Пожалуйста, свяжитесь с адвокатом и будьте на связи.';

  const copySms = async () => {
    try {
      await navigator.clipboard.writeText(smsTemplate);
      setCopiedSms(true);
      setTimeout(() => setCopiedSms(false), 2500);
    } catch {
      // ignore
    }
  };

  const scenarios = [
    {
      titleRu: '1. Меня остановила или задержала полиция',
      titleKk: '1. Мені полиция тоқтатты немесе ұстады',
      sayRu: [
        '«Прошу назвать вашу должность, звание, ФИО и показать служебное удостоверение.»',
        '«Требую адвоката с момента фактического задержания (ст. 16 Конституции РК).»',
        '«Пользуюсь правом не давать показания без защитника (ст. 77 Конституции РК).»',
      ],
      sayKk: [
        '«Лауазымыңызды, шеніңізді, аты-жөніңізді айтып, қызметтік куәлігіңізді көрсетуіңізді сұраймын.»',
        '«Ұсталған сәттен бастап адвокат талап етемін (ҚР Конституциясы 16-б.).»',
        '«Қорғаушысыз жауап бермеу құқығын пайдаланамын (77-бап).»',
      ],
      dontRu: 'Не подписывайте пустые или непрочитанные протоколы; вписывайте возражения и время фактического задержания.',
      dontKk: 'Оқылмаған немесе бос хаттамаға қол қоймаңыз; ескертулеріңіз бен нақты ұсталған уақытыңызды жазыңыз.',
    },
    {
      titleRu: '2. Угрожают или принуждают к увольнению на работе',
      titleKk: '2. Жұмыста қысым көрсетіп, өз еркімен шығуға мәжбүрлейді',
      sayRu: [
        'Не пишите заявление «по собственному желанию» под давлением.',
        'Фиксируйте переписку, аудио и приказы; при получении приказа об увольнении срок обращения в суд — 1 месяц (ст. 160 ТК РК).',
      ],
      sayKk: [
        'Қысыммен «өз еркімен жұмыстан босату» туралы өтініш жазбаңыз.',
        'Хат алмасу мен бұйрықтарды сақтаңыз; даулау мерзімі — 1 ай (ҚР ЕК 160-б.).',
      ],
      dontRu: 'Не отдавайте единственный экземпляр трудового договора без расписки.',
      dontKk: 'Еңбек шартының жалғыз данасын қолхатсыз бермеңіз.',
    },
    {
      titleRu: '3. Бытовое насилие или угроза безопасности',
      titleKk: '3. Тұрмыстық зорлық-зомбылық немесе қауіп төнгенде',
      sayRu: [
        'Немедленно звоните 102 (полиция) или 111 (круглосуточная служба помощи семье и детям).',
        'Подайте заявление о вынесении защитного предписания; пройдите судебно-медицинское освидетельствование.',
      ],
      sayKk: [
        'Дереу 102 (полиция) немесе 111 (отбасы мен балаларды қолдау орталығы) нөміріне қоңырау шалыңыз.',
        'Қорғау нұсқамасын шығару туралы өтініш беріңіз және медициналық куәландырудан өтіңіз.',
      ],
      dontRu: 'Не забирайте заявление под давлением при угрозе повторного насилия.',
      dontKk: 'Қауіп сақталған жағдайда қысыммен өтінішті қайтарып алмаңыз.',
    },
    {
      titleRu: '4. Дорожно-транспортное происшествие (ДТП)',
      titleKk: '4. Жол-көлік оқиғасы (ЖКО)',
      sayRu: [
        'Включите аварийную сигнализацию, установите знак остановки, вызовите 102 и при пострадавших 103.',
        'Сфотографируйте расположение машин, тормозной путь, номера участников и свидетелей до перемещения авто.',
      ],
      sayKk: [
        'Апаттық дабылды қосыңыз, тоқтау белгісін қойыңыз, 102 шақырыңыз (зардап шегушілер болса 103).',
        'Көліктерді жылжытпай тұрып, орналасуын, нөмірлерді және куәгерлерді фотоға түсіріңіз.',
      ],
      dontRu: 'Не уезжайте с места ДТП без оформления (Европротокол возможен лишь при мелком ущербе, согласии обеих сторон и полисах).',
      dontKk: 'Оқиға орнынан ресімдеусіз кетпеңіз.',
    },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Soft Emergency Top Strip */}
      <section className="rounded-[20px] bg-[#FEF2F2] dark:bg-red-950/35 border border-red-200 dark:border-red-800/40 text-[#14213D] dark:text-[#F3F4F6] p-6 sm:p-8 space-y-4">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-300">
          <ShieldAlert className="w-4 h-4" strokeWidth={1.5} />
          <span>{isKk ? 'ОФЛАЙН-ДАЙЫН · ШҰҒЫЛ КӨМЕК' : 'ЭКСТРЕННАЯ ПАМЯТКА · РАБОТАЕТ В ОФЛАЙНЕ (PWA)'}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.01em] text-[#14213D] dark:text-white">
          {isKk ? 'SOS: шұғыл құқықтық жадынама' : 'SOS: что делать прямо сейчас'}
        </h1>
        <p className="text-sm sm:text-base text-[#14213D]/80 dark:text-[#F3F4F6]/85 max-w-3xl">
          {isKk
            ? 'Алғашқы минуттарда не айту керек, неге қол қоймау керек және шұғыл нөмірлер.'
            : 'Чёткие фразы, запретные ошибки и мгновенный вызов экстренных служб Казахстана.'}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 tabular-nums">
          {[
            {num: '102', name: isKk ? 'Полиция' : 'Полиция'},
            {num: '112', name: isKk ? 'ТЖ / Құтқару' : 'Единая ЧС'},
            {num: '103', name: isKk ? 'Жедел жәрдем' : 'Скорая'},
            {num: '111', name: isKk ? 'Сенім желісі' : 'Семья / дети'},
            {num: '1414', name: 'eGov'},
          ].map((item) => (
            <a
              key={item.num}
              href={`tel:${item.num}`}
              className="px-3 py-3 min-h-[56px] rounded-xl bg-white dark:bg-[#161F30] border border-red-200 dark:border-red-800/40 text-red-700 dark:text-red-200 font-bold text-center flex flex-col items-center justify-center hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
            >
              <span className="inline-flex items-center gap-1.5 text-lg tabular-nums">
                <PhoneCall className="w-4 h-4 text-red-600 dark:text-red-300" strokeWidth={1.5} />
                {item.num}
              </span>
              <span className="text-[11px] opacity-80 font-medium text-[#14213D] dark:text-[#F3F4F6]">{item.name}</span>
            </a>
          ))}
        </div>
      </section>

      {/* Quick SOS SMS Copy Card */}
      <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold tracking-[-0.01em]">
            {isKk ? 'Туыстарға немесе адвокатқа шұғыл SMS үлгісі' : 'Быстрое SMS-сообщение близким или адвокату'}
          </h2>
          <button
            type="button"
            onClick={() => void copySms()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
          >
            {copiedSms ? <Check className="w-4 h-4" strokeWidth={1.5} /> : <Copy className="w-4 h-4" strokeWidth={1.5} />}
            <span>{copiedSms ? (isKk ? 'Көшірілді' : 'Скопировано') : (isKk ? 'Мәтінді көшіру' : 'Скопировать текст')}</span>
          </button>
        </div>
        <p className="text-sm bg-[#F7F8FA] dark:bg-[#0F1623] p-4 rounded-xl border border-[#14213D]/10 dark:border-white/10 leading-relaxed">
          {smsTemplate}
        </p>
      </section>

      {/* 4 Crisis Scenarios */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {scenarios.map((sc, i) => (
          <article
            key={i}
            className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 space-y-3 shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none"
          >
            <h2 className="text-lg font-bold tracking-[-0.01em] text-[#14213D] dark:text-[#F3F4F6]">
              {isKk ? sc.titleKk : sc.titleRu}
            </h2>
            <ul className="space-y-2 text-sm">
              {(isKk ? sc.sayKk : sc.sayRu).map((line, idx) => (
                <li key={idx} className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/10 dark:border-white/10">
                  ✓ {line}
                </li>
              ))}
            </ul>
            <div className="p-3 rounded-xl bg-[#FEF2F2] dark:bg-red-950/30 border border-red-200 dark:border-red-800/40 text-xs font-semibold text-red-900 dark:text-red-200">
              ✕ {isKk ? sc.dontKk : sc.dontRu}
            </div>
          </article>
        ))}
      </section>

      {/* Bot escalation */}
      <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm font-semibold">
          {isKk ? 'Қауіпсіз жердесіз бе? ЖИ-ботпен ары қарайғы қадамдарды талдаңыз.' : 'Когда окажетесь в безопасности — разберите ситуацию и составьте жалобу с ИИ-ботом.'}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/bot')}
          className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
          <span>{isKk ? 'ЖИ-ботты ашу' : 'Открыть ИИ-бота'}</span>
        </button>
      </section>
    </div>
  );
}
