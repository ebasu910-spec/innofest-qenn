import {useEffect, useState} from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Eye,
  EyeOff,
  LogIn,
  MapPin,
  MessageSquare,
  Phone,
  PhoneCall,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {motion, useReducedMotion} from 'motion/react';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiFetch} from '../lib/api.ts';
import {BRAND_CONFIG, getBrandName} from '../lib/brand.config.ts';
import type {CompanyCardData} from '../shared/types.ts';
import {StarRating} from '../components/StarRating.tsx';
import {ScalesIllustration} from '../components/ScalesIllustration.tsx';
import {KazakhOrnamentSvg} from '../components/KazakhOrnamentSvg.tsx';
import {LegalBackdrop} from '../components/LegalBackdrop.tsx';
import {VerifiedSealStamp} from '../components/VerifiedSealStamp.tsx';
import type {AppRoute} from '../components/Header.tsx';
import {
  buttonTapProps,
  cardHoverProps,
  cardStaggerContainer,
  cardStaggerItem,
  heroStaggerContainer,
  heroStaggerItem,
  MOTION_EASE,
  sectionRevealProps,
} from '../lib/motion.ts';

interface HomePageProps {
  onNavigate: (path: AppRoute) => void;
}

const STEP_ICONS = [BookOpen, BookOpen, ShieldCheck];

export function HomePage({onNavigate}: HomePageProps) {
  const {language, t} = useI18n();
  const {user} = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const isKk = language === 'kk';
  const isMinor = Boolean(user?.isMinor);
  const brandTitle = getBrandName(language);

  const [topCompany, setTopCompany] = useState<CompanyCardData | null>(null);
  const [loadingTop, setLoadingTop] = useState(true);
  const [showTopPhone, setShowTopPhone] = useState(false);
  const hasPhotoBackdrop = Boolean(BRAND_CONFIG.heroBackgroundPhoto?.trim());

  useEffect(() => {
    let active = true;
    apiFetch<{company: CompanyCardData | null}>('/api/companies/top')
      .then((res) => {
        if (active) setTopCompany(res.company);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingTop(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const highlightedBrand = `«${brandTitle}»`;

  const companyName = topCompany ? (isKk && topCompany.nameKk ? topCompany.nameKk : topCompany.name) : '';
  const companyCity = topCompany ? (isKk && topCompany.cityKk ? topCompany.cityKk : topCompany.city) : '';
  const companyDesc = topCompany
    ? isKk && topCompany.descriptionKk
      ? topCompany.descriptionKk
      : topCompany.description
    : '';

  return (
    <div className="space-y-14 lg:space-y-24 pb-10">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#14213D]/10 dark:border-white/10">
        <LegalBackdrop watermarkText="§" showColonnade showBottomOrnament />

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-16 lg:pb-20 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <motion.div
            variants={heroStaggerContainer}
            initial="hidden"
            animate="visible"
            className="lg:col-span-7 space-y-6 text-left"
          >
            <motion.div
              variants={heroStaggerItem}
              className={`inline-flex items-center gap-2 text-xs font-semibold tracking-wide ${
                hasPhotoBackdrop ? 'text-[#FFE08A]' : 'text-[#B8860B]'
              }`}
            >
              <Scale className="w-5 h-5 shrink-0" strokeWidth={1.5} />
              <span>{isKk ? 'Қазақстан Республикасы' : 'Республика Казахстан'}</span>
            </motion.div>

            <motion.h1
              variants={heroStaggerItem}
              className={`text-3xl sm:text-5xl lg:text-[48px] font-bold tracking-[-0.01em] leading-[1.14] ${
                hasPhotoBackdrop ? 'text-white' : 'text-[#14213D] dark:text-[#F3F4F6]'
              }`}
            >
              {isKk ? (
                <>
                  <span className="relative inline-block">
                    <span>{highlightedBrand}</span>
                    <motion.span
                      aria-hidden="true"
                      initial={prefersReducedMotion ? {scaleX: 1} : {scaleX: 0}}
                      animate={{scaleX: 1}}
                      transition={
                        prefersReducedMotion
                          ? {duration: 0}
                          : {duration: 0.75, delay: 0.4, ease: MOTION_EASE}
                      }
                      style={{originX: 0}}
                      className="block h-[2px] w-full bg-gradient-to-r from-[#B8860B] via-[#F5B301] to-[#B8860B] rounded-full mt-1.5"
                    />
                  </span>{' '}
                  жобасына қош келдіңіз
                </>
              ) : (
                <>
                  Добро пожаловать в{' '}
                  <span className="relative inline-block">
                    <span>{highlightedBrand}</span>
                    <motion.span
                      aria-hidden="true"
                      initial={prefersReducedMotion ? {scaleX: 1} : {scaleX: 0}}
                      animate={{scaleX: 1}}
                      transition={
                        prefersReducedMotion
                          ? {duration: 0}
                          : {duration: 0.75, delay: 0.4, ease: MOTION_EASE}
                      }
                      style={{originX: 0}}
                      className="block h-[2px] w-full bg-gradient-to-r from-[#B8860B] via-[#F5B301] to-[#B8860B] rounded-full mt-1.5"
                    />
                  </span>
                </>
              )}
            </motion.h1>

            <motion.p
              variants={heroStaggerItem}
              className={`text-base sm:text-xl font-medium leading-[1.6] max-w-[58ch] ${
                hasPhotoBackdrop ? 'text-[#93C5FD]' : 'text-[#1D4ED8] dark:text-[#93C5FD]'
              }`}
            >
              {t.home.description}
            </motion.p>

            <motion.blockquote variants={heroStaggerItem} className="pt-1 space-y-1 max-w-[58ch] border-l-2 border-[#B8860B]/60 pl-4">
              <p className={`font-quote text-lg sm:text-xl leading-snug ${hasPhotoBackdrop ? 'text-white' : 'text-[#14213D] dark:text-[#F3F4F6]'}`}>
                {t.home.quoteText}
              </p>
              <footer className={`text-sm font-medium ${hasPhotoBackdrop ? 'text-white/75' : 'text-[#14213D]/65 dark:text-[#F3F4F6]/65'}`}>
                — {t.home.quoteAuthor}
              </footer>
            </motion.blockquote>

            <motion.div variants={heroStaggerItem} className="flex flex-wrap items-center gap-3 pt-2">
              <motion.button
                {...buttonTapProps}
                type="button"
                onClick={() => onNavigate('/bot')}
                className="btn-gold-shine inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#B8860B] hover:bg-[#9A7008] text-white text-sm sm:text-base font-semibold shadow-sm transition-all duration-200 cursor-pointer min-h-[44px]"
              >
                <MessageSquare className="w-5 h-5" strokeWidth={1.5} />
                <span>{t.home.startBtn}</span>
                <ArrowRight className="w-5 h-5" strokeWidth={1.5} />
              </motion.button>

              <motion.button
                {...buttonTapProps}
                type="button"
                onClick={() => onNavigate(user ? '/profile' : '/auth')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-[#14213D] dark:text-[#F3F4F6] text-sm sm:text-base font-semibold hover:border-[#14213D]/35 dark:hover:border-white/30 transition-all duration-200 cursor-pointer min-h-[44px]"
              >
                <LogIn className="w-5 h-5 text-[#B8860B]" strokeWidth={1.5} />
                <span>{user ? t.home.profileBtn : t.home.authBtn}</span>
              </motion.button>
            </motion.div>
          </motion.div>

          <motion.div
            initial={prefersReducedMotion ? false : {opacity: 0, y: 16}}
            animate={{opacity: 1, y: 0}}
            transition={prefersReducedMotion ? {duration: 0} : {duration: 0.6, delay: 0.2, ease: MOTION_EASE}}
            className="lg:col-span-5 flex flex-col items-center justify-center"
          >
            <ScalesIllustration caption={isKk ? 'Мән-жайды анықтайық' : t.home.scalesCaption} />
          </motion.div>
        </div>
      </section>

      {/* 2. TOP LAW COMPANY (ONLY card with thick gold border) */}
      <motion.section {...sectionRevealProps} id="top-company" className="max-w-[1200px] mx-auto px-4 sm:px-6 text-left">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.01em] text-[#14213D] dark:text-[#F3F4F6]">
              {t.home.topCompanyHeading}
            </h2>
            <p className="text-base text-[#14213D]/65 dark:text-[#F3F4F6]/65 max-w-[65ch]">{t.home.topCompanySub}</p>
          </div>
        </div>

        {loadingTop ? (
          <div className="border-4 border-[#B8860B]/35 rounded-[20px] p-6 bg-white dark:bg-[#161F30] skeleton-shimmer h-44" />
        ) : topCompany ? (
          <div className="border-4 border-[#B8860B] rounded-[20px] p-6 sm:p-8 bg-white dark:bg-[#161F30] shadow-[0_8px_30px_rgba(20,33,61,0.06)] space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex flex-wrap items-center gap-2.5">
                  <Building2 className="w-5 h-5 text-[#B8860B] shrink-0" strokeWidth={1.5} />
                  <h3 className="text-xl sm:text-2xl font-semibold tracking-[-0.01em]">{companyName}</h3>
                  {topCompany.isDemo && (
                    <span className="px-2 py-0.5 rounded-md bg-[#14213D]/6 dark:bg-white/10 text-[11px] font-medium text-[#14213D]/60 dark:text-[#F3F4F6]/65">
                      {t.profile.demoDataBadge}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#14213D]/75 dark:text-[#F3F4F6]/75 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 opacity-70" strokeWidth={1.5} />
                    {companyCity}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-4 h-4 opacity-70" strokeWidth={1.5} />
                    {topCompany.lawyersCount} {t.home.lawyersCountLabel}
                  </span>
                  <span>·</span>
                  <span>
                    {isKk ? 'БСН' : 'БИН'} {topCompany.bin}
                    {topCompany.isDemo ? ` (${t.profile.demoShortTag})` : ''}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-left sm:text-right">
                <div>
                  {topCompany.reviewsCount < 3 ? (
                    <div className="inline-flex items-center gap-2">
                      <StarRating rating={0} muted showValue={false} size={20} />
                      <span className="px-2 py-0.5 rounded-md bg-[#14213D]/8 dark:bg-white/10 text-xs font-medium text-[#14213D]/75 dark:text-[#F3F4F6]/75">
                        {t.profile.newOnPlatform}
                      </span>
                    </div>
                  ) : (
                    <StarRating rating={topCompany.ratingAvg} size={22} />
                  )}
                  <p className="mt-1 text-xs font-medium text-[#14213D]/65 dark:text-[#F3F4F6]/65 tabular-nums">
                    {t.profile.reviewsOnPlatform}: {topCompany.reviewsCount}
                  </p>
                </div>
                <VerifiedSealStamp size="md" />
              </div>
            </div>

            <p className="text-base text-[#1D4ED8] dark:text-[#93C5FD] leading-[1.6] max-w-[65ch]">
              {companyDesc}
            </p>

            <div className="pt-4 border-t border-[#14213D]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {user && !isMinor && topCompany.publicPhone && showTopPhone ? (
                  <a
                    href={`tel:${topCompany.publicPhone}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4 transition-colors tabular-nums"
                  >
                    <Phone className="w-5 h-5 text-[#B8860B]" strokeWidth={1.5} />
                    <span>{topCompany.publicPhone}</span>
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#14213D]/85 dark:text-[#F3F4F6]/85 tabular-nums">
                    <Phone className="w-5 h-5 text-[#B8860B]" strokeWidth={1.5} />
                    <span>{topCompany.maskedPhone}</span>
                  </span>
                )}

                {user && !isMinor && topCompany.publicPhone ? (
                  <button
                    type="button"
                    onClick={() => setShowTopPhone((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#14213D]/15 dark:border-white/15 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#F7F8FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {showTopPhone ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showTopPhone ? t.profile.hidePhoneBtn : t.profile.showPhoneBtn}</span>
                  </button>
                ) : (
                  !isMinor && (
                    <span className="text-xs text-[#14213D]/55 dark:text-[#F3F4F6]/55">
                      {t.profile.loginToRevealPhone}
                    </span>
                  )
                )}
              </div>

              {!isMinor ? (
                <button
                  type="button"
                  onClick={() => onNavigate('/profile/lawyers')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4 cursor-pointer min-h-[44px]"
                >
                  <span>{t.home.viewDirectoryBtn}</span>
                  <ArrowRight className="w-5 h-5" strokeWidth={1.5} />
                </button>
              ) : (
                <span className="text-xs font-medium text-[#14213D]/65 dark:text-[#F3F4F6]/65">
                  {t.home.minorDirectoryNote}
                </span>
              )}
            </div>
          </div>
        ) : null}
      </motion.section>

      <KazakhOrnamentSvg className="opacity-65 max-w-[1200px] mx-auto px-4 sm:px-6" />

      {/* 3. HOW IT WORKS (3 SHORT STEPS) */}
      <motion.section {...sectionRevealProps} className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-6">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.01em] text-[#14213D] dark:text-[#F3F4F6]">
          {t.home.pillarsTitle}
        </h2>
        <motion.div
          variants={cardStaggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{once: true, margin: '-80px'}}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {t.home.pillars.map((p, idx) => {
            const Icon = STEP_ICONS[idx % STEP_ICONS.length];
            return (
              <motion.div
                key={idx}
                variants={cardStaggerItem}
                {...cardHoverProps}
                className="relative overflow-hidden bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 hover:border-[#14213D]/25 dark:hover:border-white/25 rounded-2xl p-6 space-y-3 shadow-[0_8px_30px_rgba(20,33,61,0.06)] transition-all duration-200 before:absolute before:inset-y-0 before:left-0 before:w-[2px] before:bg-[#B8860B] before:opacity-0 hover:before:opacity-100 before:transition-opacity"
              >
                <div className="flex items-center justify-between">
                  <span className="w-11 h-11 rounded-xl bg-[#F5B301]/12 text-[#B8860B] inline-flex items-center justify-center">
                    <Icon className="w-5 h-5" strokeWidth={1.5} />
                  </span>
                  <span className="text-xs font-semibold text-[#B8860B] tabular-nums">0{idx + 1}</span>
                </div>
                <h3 className="text-lg font-semibold tracking-[-0.01em]">{p.title}</h3>
                <p className="text-sm sm:text-base text-[#14213D]/75 dark:text-[#F3F4F6]/75 leading-[1.6]">{p.body}</p>
              </motion.div>
            );
          })}
        </motion.div>
      </motion.section>

      <KazakhOrnamentSvg className="opacity-65 max-w-[1200px] mx-auto px-4 sm:px-6" />

      {/* 4. EMERGENCY HELP STRIP */}
      <motion.section {...sectionRevealProps} className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="rounded-2xl bg-[#FEF2F2] dark:bg-red-950/25 border border-red-200 dark:border-red-900/50 p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-red-700 dark:text-red-300">
              <ShieldAlert className="w-5 h-5" strokeWidth={1.5} />
              <span>{isKk ? 'Шұғыл көмек:' : 'Экстренная помощь:'}</span>
            </span>
            {[
              {num: '102', label: isKk ? 'Полиция' : 'Полиция'},
              {num: '103', label: isKk ? 'Жедел жәрдем' : 'Скорая'},
              {num: '112', label: isKk ? 'Құтқару' : 'ЧС'},
              {num: '111', label: isKk ? 'Сенім' : 'Семья'},
              {num: '1414', label: 'eGov'},
            ].map((em) => (
              <a
                key={em.num}
                href={`tel:${em.num}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#161F30] border border-red-200/80 dark:border-red-900/40 text-xs font-semibold text-red-900 dark:text-red-200 hover:border-red-400 transition-colors min-h-[40px]"
              >
                <PhoneCall className="w-4 h-4 text-red-600 dark:text-red-400" strokeWidth={1.5} />
                <span>
                  {em.num} {em.label}
                </span>
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/sos')}
            className="text-sm font-semibold text-red-700 dark:text-red-300 hover:underline underline-offset-4 cursor-pointer min-h-[44px]"
          >
            {isKk ? 'SOS жадынама →' : 'Памятка SOS →'}
          </button>
        </div>
      </motion.section>
    </div>
  );
}
