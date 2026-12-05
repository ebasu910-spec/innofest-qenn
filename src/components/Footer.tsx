import {PhoneCall} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {BRAND_CONFIG} from '../lib/brand.config.ts';
import {KazakhOrnamentSvg} from './KazakhOrnamentSvg.tsx';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({onNavigate}: FooterProps) {
  const {language, setLanguage} = useI18n();
  const isKk = language === 'kk';
  const tagline = isKk ? BRAND_CONFIG.tagline.kk : BRAND_CONFIG.tagline.ru;

  return (
    <footer className="mt-16 lg:mt-24 border-t border-[#B8860B]/30 bg-[#14213D] dark:bg-[#0B1220] text-[#F3F4F6] pb-20 md:pb-10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-6 space-y-9">
        <KazakhOrnamentSvg className="opacity-55" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand & Mission */}
          <div className="space-y-3.5">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-3 cursor-pointer text-left group"
            >
              <img
                src={BRAND_CONFIG.logoMarkDark}
                alt={BRAND_CONFIG.name}
                width={42}
                height={42}
                decoding="async"
                className="w-10 h-10 shrink-0 object-contain"
              />
              <div className="leading-tight">
                <div className="font-bold text-base tracking-[0.06em] text-white group-hover:text-[#FFE08A] transition-colors">
                  {BRAND_CONFIG.name}
                </div>
                <div className="text-[11px] font-medium text-[#93C5FD]">{tagline}</div>
              </div>
            </button>
            <p className="text-xs text-white/75 leading-relaxed">
              {isKk
                ? 'Қазақстан Республикасы азаматтарына арналған құқықтық білім, ЖИ-кеңес, құжаттар конструкторы және тексерілген заңгерлер порталы.'
                : 'Правовая экосистема для граждан Казахстана: Конституция РК, ИИ-помощник, конструктор документов, карта помощи и проверенные юристы.'}
            </p>
            <a
              href={`mailto:${BRAND_CONFIG.supportEmail}`}
              className="block text-xs font-medium text-[#FFE08A] hover:underline underline-offset-4"
            >
              {BRAND_CONFIG.supportEmail}
            </a>
            <div className="inline-flex rounded-xl border border-white/15 bg-white/[0.06] p-0.5">
              <button
                type="button"
                onClick={() => setLanguage('ru')}
                className={`px-3 py-1 rounded-[10px] text-xs font-semibold cursor-pointer transition-colors ${
                  language === 'ru'
                    ? 'bg-[#B8860B] text-white'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                RU
              </button>
              <button
                type="button"
                onClick={() => setLanguage('kk')}
                className={`px-3 py-1 rounded-[10px] text-xs font-semibold cursor-pointer transition-colors ${
                  language === 'kk'
                    ? 'bg-[#B8860B] text-white'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                KK
              </button>
            </div>
          </div>

          {/* Learning & Tools */}
          <div className="space-y-2.5 text-sm">
            <h3 className="font-semibold text-xs uppercase tracking-wider text-[#FFE08A]">
              {isKk ? 'Білім және құралдар' : 'Знания и инструменты'}
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm font-medium text-white/80">
              <li>
                <button type="button" onClick={() => onNavigate('/constitution')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer text-left">
                  {isKk ? 'ҚР Конституциясы және кодекстер' : 'Конституция РК и кодексы'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/situations')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer text-left">
                  {isKk ? '12 өмірлік жағдай' : '12 жизненных ситуаций'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/templates')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer text-left">
                  {isKk ? 'Құжат үлгілері (20)' : 'Библиотека шаблонов (20)'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/calculators')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer text-left">
                  {isKk ? 'Құқықтық калькуляторлар' : 'Правовые калькуляторы'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/academy')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer text-left">
                  {isKk ? 'Құқықтық паспорт және Академия' : 'Правовой паспорт и Академия'}
                </button>
              </li>
            </ul>
          </div>

          {/* Services & Info */}
          <div className="space-y-2.5 text-sm">
            <h3 className="font-semibold text-xs uppercase tracking-wider text-[#FFE08A]">
              {isKk ? 'Сервис және серіктестер' : 'Сервис и информация'}
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm font-medium text-white/80">
              <li>
                <button type="button" onClick={() => onNavigate('/map')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer text-left">
                  {isKk ? 'Тегін көмек картасы' : 'Карта бесплатной помощи'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/blog')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer text-left">
                  {isKk ? 'Құқықтық блог' : 'Правовой блог'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/pricing')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer text-left">
                  {isKk ? 'Заңгерлерге арналған тарифтер' : 'Тарифы для юристов'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/about')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer text-left">
                  {isKk ? 'Жоба туралы және Жол картасы' : 'О проекте и Дорожная карта'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/faq')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer text-left">
                  FAQ
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/contacts')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer text-left">
                  {isKk ? 'Байланыс' : 'Контакты'}
                </button>
              </li>
            </ul>
          </div>

          {/* Emergency Numbers */}
          <div className="space-y-3 rounded-2xl bg-red-950/45 border border-red-400/25 p-4">
            <h3 className="font-semibold text-xs tracking-wide text-red-200">
              {isKk ? 'Шұғыл нөмірлер (ҚР)' : 'Экстренная помощь (РК)'}
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
              <a href="tel:102" className="px-2.5 py-2 rounded-xl bg-white/10 border border-white/15 text-white font-semibold inline-flex items-center gap-1.5 hover:border-red-300/60 transition-colors">
                <PhoneCall className="w-4 h-4 text-red-300" strokeWidth={1.5} />
                <span>102 · {isKk ? 'Полиция' : 'Полиция'}</span>
              </a>
              <a href="tel:112" className="px-2.5 py-2 rounded-xl bg-white/10 border border-white/15 text-white font-semibold inline-flex items-center gap-1.5 hover:border-red-300/60 transition-colors">
                <PhoneCall className="w-4 h-4 text-red-300" strokeWidth={1.5} />
                <span>112 · {isKk ? 'Құтқару' : 'ЧС'}</span>
              </a>
              <a href="tel:111" className="px-2.5 py-2 rounded-xl bg-white/10 border border-white/15 text-white font-semibold inline-flex items-center gap-1.5 hover:border-amber-300/60 transition-colors">
                <PhoneCall className="w-4 h-4 text-[#FFE08A]" strokeWidth={1.5} />
                <span>111 · {isKk ? 'Сенім' : 'Семья'}</span>
              </a>
              <a href="tel:1414" className="px-2.5 py-2 rounded-xl bg-white/10 border border-white/15 text-white font-semibold inline-flex items-center gap-1.5 hover:border-blue-300/60 transition-colors">
                <PhoneCall className="w-4 h-4 text-[#93C5FD]" strokeWidth={1.5} />
                <span>1414 · eGov</span>
              </a>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/sos')}
              className="w-full py-2.5 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer transition-colors min-h-[44px]"
            >
              {isKk ? 'SOS: шұғыл жадынама' : 'SOS: меня задержали / кризис'}
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-white/12 flex flex-wrap items-center justify-between gap-3 text-xs text-white/65">
          <p>
            © {new Date().getFullYear()} {BRAND_CONFIG.name}.{' '}
            {isKk
              ? 'Ақпарат анықтамалық сипатта болады және заңгерлік қызметті алмастырмайды.'
              : 'Информация носит справочный характер и не заменяет персональную консультацию адвоката.'}
          </p>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer">
              {isKk ? 'Құпиялылық' : 'Конфиденциальность'}
            </button>
            <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-[#FFE08A] hover:underline underline-offset-4 cursor-pointer">
              {isKk ? 'Пайдалану ережелері' : 'Пользовательское соглашение'}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
