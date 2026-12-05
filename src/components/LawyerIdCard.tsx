import {useState} from 'react';
import {ShieldCheck, Phone, MessageSquarePlus, Building2, Flag, GitCompare, Eye, EyeOff} from 'lucide-react';
import type {LawyerCardData} from '../shared/types.ts';
import {pluralYearsRu} from '../shared/lawyerStats.ts';
import {StarRating} from './StarRating.tsx';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiFetch} from '../lib/api.ts';
import {VerifiedSealStamp} from './VerifiedSealStamp.tsx';

interface LawyerIdCardProps {
  lawyer: LawyerCardData;
  onReviewSubmitted?: () => void;
  compact?: boolean;
  isCompared?: boolean;
  onToggleCompare?: (lawyer: LawyerCardData) => void;
}

export function LawyerIdCard({
  lawyer,
  onReviewSubmitted,
  compact = false,
  isCompared = false,
  onToggleCompare,
}: LawyerIdCardProps) {
  const {language, t} = useI18n();
  const {user} = useAuth();
  const isKk = language === 'kk';

  const specs = isKk && lawyer.specializationKk?.length ? lawyer.specializationKk : lawyer.specialization;
  const city = isKk && lawyer.cityKk ? lawyer.cityKk : lawyer.city;
  const bio = isKk && lawyer.bioKk ? lawyer.bioKk : lawyer.bio;
  const companyName = isKk && lawyer.companyNameKk ? lawyer.companyNameKk : lawyer.companyName;

  const [showReviews, setShowReviews] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [ratingInput, setRatingInput] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [caseCategory, setCaseCategory] = useState(specs[0] || (isKk ? 'Азаматтық құқық' : 'Гражданское право'));
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [reportedIds, setReportedIds] = useState<string[]>([]);

  const canReview = Boolean(user && !user.isMinor && user.id !== lawyer.userId);
  const canRevealPhone = Boolean(user && !user.isMinor && lawyer.publicPhone);
  const expUnit = isKk ? 'жыл' : pluralYearsRu(lawyer.experienceYears);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: {
          lawyerId: lawyer.id,
          companyId: lawyer.companyId,
          rating: ratingInput,
          text: reviewText,
          caseCategory,
        },
      });
      setReviewText('');
      setSuccessMsg(isKk ? 'Пікір жарияланды' : 'Отзыв опубликован');
      onReviewSubmitted?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка отправки отзыва');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportReview = async (reviewId: string) => {
    if (reportedIds.includes(reviewId)) return;
    try {
      await apiFetch(`/api/reviews/${reviewId}/report`, {
        method: 'POST',
        body: {reason: 'Подозрительный или некорректный отзыв'},
      });
      setReportedIds((prev) => [...prev, reviewId]);
    } catch {
      // ignore
    }
  };

  return (
    <article className="relative overflow-hidden bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 shadow-[0_8px_30px_rgba(20,33,61,0.06)] text-[#14213D] dark:text-[#F3F4F6] space-y-4 transition-all duration-200 before:absolute before:inset-y-0 before:left-0 before:w-[2px] before:bg-[#B8860B] before:opacity-0 hover:before:opacity-100 before:transition-opacity">
      <div className="flex flex-col sm:flex-row gap-4 items-start">
        <div className="w-20 h-24 rounded-2xl border border-[#14213D]/10 dark:border-white/10 bg-[#F7F8FA] dark:bg-[#0F1623] flex items-center justify-center shrink-0 overflow-hidden">
          <svg width="64" height="72" viewBox="0 0 64 72" fill="none" aria-hidden="true">
            <rect width="64" height="72" fill="currentColor" fillOpacity="0.03" />
            <circle cx="32" cy="24" r="12" fill="currentColor" fillOpacity="0.2" />
            <path d="M12 64C12 50 21 42 32 42C43 42 52 50 52 64" fill="currentColor" fillOpacity="0.2" />
          </svg>
        </div>

        <div className="flex-1 min-w-0 w-full space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold tracking-[-0.01em] leading-tight">{lawyer.fullName}</h3>
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
                <span>{t.profile.verifiedLawyer}</span>
              </span>
              <VerifiedSealStamp size="sm" />
              {lawyer.isDemo && (
                <span className="px-2 py-0.5 rounded-md bg-[#14213D]/6 dark:bg-white/10 text-[11px] font-medium text-[#14213D]/60 dark:text-[#F3F4F6]/65">
                  {t.profile.demoDataBadge}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#14213D]/75 dark:text-[#F3F4F6]/75 tabular-nums">
            <span>
              {t.profile.birthYearLabel}: {lawyer.birthYear}
            </span>
            <span>·</span>
            <span>
              {t.profile.experienceLabel}: {lawyer.experienceYears} {expUnit}
            </span>
            <span>·</span>
            <span>{city}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {lawyer.licenseNumber && (
              <span className="text-[#14213D]/65 dark:text-[#F3F4F6]/65 tabular-nums">
                {t.profile.licenseLabel}: {lawyer.licenseNumber}
                {lawyer.isDemo ? ` (${t.profile.demoShortTag})` : ''}
              </span>
            )}
            {companyName && (
              <span className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] dark:text-[#93C5FD]">
                <Building2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                <span>{companyName}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Specializations (2-4 chips) */}
      <div className="flex flex-wrap gap-2 pt-3 border-t border-[#14213D]/8 dark:border-white/10">
        {specs.map((spec, idx) => (
          <span
            key={idx}
            className="px-2.5 py-1 rounded-lg bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/10 dark:border-white/10 text-xs font-medium text-[#14213D]/85 dark:text-[#F3F4F6]/85"
          >
            {spec}
          </span>
        ))}
      </div>

      {/* Stats + Smoothed Rating / Newcomer + Masked Phone */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#14213D]/85 dark:text-[#F3F4F6]/85 tabular-nums">
          <span>
            {t.profile.casesCompleted}: <strong className="font-semibold">{lawyer.casesClosedBand}</strong>
          </span>
          <span>·</span>
          <span>
            {t.profile.successRateLabel}:{' '}
            <strong className="font-semibold text-[#B8860B]">
              {lawyer.winRatePercent !== null ? `${lawyer.winRatePercent} %` : t.profile.insufficientData}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {lawyer.isNewOnPlatform ? (
            <>
              <StarRating rating={0} muted showValue={false} size={17} />
              <span className="px-2 py-0.5 rounded-md bg-[#14213D]/8 dark:bg-white/10 text-xs font-medium text-[#14213D]/75 dark:text-[#F3F4F6]/75">
                {t.profile.newOnPlatform}
              </span>
            </>
          ) : (
            <StarRating rating={lawyer.ratingAvg} size={17} />
          )}
          <span className="text-xs text-[#14213D]/65 dark:text-[#F3F4F6]/65 tabular-nums">
            {t.profile.reviewsOnPlatform}: {lawyer.reviewsCount}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canRevealPhone && showPhone ? (
            <a
              href={`tel:${lawyer.publicPhone}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4 tabular-nums"
            >
              <Phone className="w-4 h-4 text-[#B8860B]" strokeWidth={1.5} />
              <span>{lawyer.publicPhone}</span>
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14213D]/85 dark:text-[#F3F4F6]/85 tabular-nums">
              <Phone className="w-4 h-4 text-[#B8860B]" strokeWidth={1.5} />
              <span>{lawyer.maskedPhone}</span>
            </span>
          )}

          {canRevealPhone ? (
            <button
              type="button"
              onClick={() => setShowPhone((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#14213D]/15 dark:border-white/15 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#F7F8FA] dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              {showPhone ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPhone ? t.profile.hidePhoneBtn : t.profile.showPhoneBtn}</span>
            </button>
          ) : (
            <span className="text-xs text-[#14213D]/55 dark:text-[#F3F4F6]/55">
              {t.profile.loginToRevealPhone}
            </span>
          )}
        </div>
      </div>

      {!compact && bio && (
        <p className="text-sm text-[#14213D]/80 dark:text-[#F3F4F6]/80 leading-[1.6]">{bio}</p>
      )}

      {!compact && lawyer.vacancies.length > 0 && (
        <div className="pt-3 border-t border-[#14213D]/8 dark:border-white/10 space-y-2">
          {lawyer.vacancies.map((v) => {
            const vTitle = isKk && v.titleKk ? v.titleKk : v.title;
            const vDesc = isKk && v.descriptionKk ? v.descriptionKk : v.description;
            return (
              <div
                key={v.id}
                className="bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/10 dark:border-white/10 rounded-xl p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{vTitle}</span>
                  <span className="text-xs font-semibold text-[#B8860B] tabular-nums">{v.priceLabel}</span>
                </div>
                <p className="mt-1 text-xs text-[#14213D]/70 dark:text-[#F3F4F6]/70">{vDesc}</p>
              </div>
            );
          })}
        </div>
      )}

      {!compact && (
        <div className="pt-3 border-t border-[#14213D]/8 dark:border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowReviews((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4 cursor-pointer min-h-[36px]"
            >
              <MessageSquarePlus className="w-4 h-4" strokeWidth={1.5} />
              <span>
                {showReviews
                  ? isKk
                    ? 'Пікірлерді жасыру'
                    : 'Скрыть отзывы'
                  : `${isKk ? 'Пікірлер' : 'Отзывы'} (${lawyer.reviews.length})`}
              </span>
            </button>

            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(lawyer)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-all duration-200 min-h-[36px] ${
                  isCompared
                    ? 'bg-[#B8860B] text-white border-[#B8860B]'
                    : 'border-[#14213D]/15 dark:border-white/15 hover:bg-[#F7F8FA] dark:hover:bg-white/10'
                }`}
              >
                <GitCompare className="w-4 h-4" strokeWidth={1.5} />
                <span>
                  {isCompared
                    ? isKk
                      ? 'Салыстыруда'
                      : 'В сравнении'
                    : isKk
                      ? 'Салыстыру'
                      : 'Сравнить'}
                </span>
              </button>
            )}
          </div>

          {showReviews && (
            <div className="space-y-3">
              {lawyer.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-[#F7F8FA] dark:bg-[#0F1623] rounded-xl p-3.5 border border-[#14213D]/10 dark:border-white/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{rev.authorName}</span>
                    <div className="flex items-center gap-2">
                      <StarRating rating={rev.rating} size={14} />
                      <button
                        type="button"
                        onClick={() => void handleReportReview(rev.id)}
                        disabled={reportedIds.includes(rev.id)}
                        title={isKk ? 'Пікірге шағымдану' : 'Пожаловаться на отзыв'}
                        className="inline-flex items-center gap-1 text-[11px] text-[#14213D]/50 dark:text-white/50 hover:text-red-600 cursor-pointer disabled:opacity-50"
                      >
                        <Flag className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>{reportedIds.includes(rev.id) ? (isKk ? 'Жіберілді' : 'Жалоба') : ''}</span>
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-[#14213D]/60 dark:text-[#F3F4F6]/60">{rev.caseCategory}</p>
                  <p className="mt-1 text-sm">{rev.text}</p>
                </div>
              ))}

              {canReview && (
                <form
                  onSubmit={(e) => void handleReviewSubmit(e)}
                  className="bg-[#F7F8FA] dark:bg-[#0F1623] rounded-xl p-4 border border-[#14213D]/10 dark:border-white/10 space-y-3"
                >
                  <div className="text-xs font-semibold">{t.profile.writeReviewTitle}</div>
                  <div className="flex flex-wrap items-center gap-3">
                    <StarRating rating={ratingInput} size={20} interactive onChange={setRatingInput} showValue={false} />
                    <input
                      type="text"
                      value={caseCategory}
                      onChange={(e) => setCaseCategory(e.target.value)}
                      placeholder={t.profile.reviewCategoryLabel}
                      className="flex-1 min-w-[160px] px-3 py-2 text-xs border border-[#14213D]/15 dark:border-white/15 rounded-xl bg-white dark:bg-[#161F30]"
                      required
                    />
                  </div>
                  <textarea
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder={t.profile.reviewTextPlaceholder}
                    rows={2}
                    minLength={8}
                    required
                    className="w-full px-3 py-2 text-sm border border-[#14213D]/15 dark:border-white/15 rounded-xl bg-white dark:bg-[#161F30]"
                  />
                  {errorMsg && <p className="text-xs text-red-600 font-semibold">{errorMsg}</p>}
                  {successMsg && <p className="text-xs text-emerald-600 font-semibold">{successMsg}</p>}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-[#14213D] dark:bg-[#B8860B] text-white dark:text-[#0F1623] text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer min-h-[44px] transition-opacity duration-200"
                  >
                    {t.profile.submitReviewBtn}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
