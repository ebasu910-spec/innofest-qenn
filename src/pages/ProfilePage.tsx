import {useEffect, useMemo, useState} from 'react';
import {
  ShieldAlert,
  Trash2,
  Search,
  FileDown,
  Plus,
  CheckCircle2,
  Clock,
  XCircle,
  Lock,
  CreditCard,
  AlertTriangle,
  GitCompare,
  X,
  CalendarClock,
  Eye,
  EyeOff,
  Phone,
} from 'lucide-react';
import {Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiDownloadFile, apiFetch} from '../lib/api.ts';
import {localizeDocumentType, localizeLegalCategory} from '../shared/categories.ts';
import {pluralYearsRu} from '../shared/lawyerStats.ts';
import type {
  CompanyCardData,
  GeneratedDocumentData,
  LawyerCardData,
  LawyerCaseData,
  SubscriptionData,
  UserCaseData,
  VacancyData,
} from '../shared/types.ts';
import {
  COMPANY_SEAT_TIERS,
  PRIVATE_LAWYER_PLANS,
  type CompanySeatsTier,
  type SubscriptionPeriod,
} from '../shared/pricing.config.ts';
import {LawyerIdCard} from '../components/LawyerIdCard.tsx';
import {StarRating} from '../components/StarRating.tsx';
import type {AppRoute} from '../components/Header.tsx';
import {EmptyStateIllustration} from '../components/EmptyStateIllustration.tsx';

export type ProfileTab = 'OVERVIEW' | 'VACANCIES' | 'CASES' | 'PRACTICE' | 'SUBSCRIPTION';

interface ProfilePageProps {
  initialTab?: ProfileTab;
  onNavigate: (path: AppRoute) => void;
}

export function ProfilePage({initialTab = 'OVERVIEW', onNavigate}: ProfilePageProps) {
  const {language, t} = useI18n();
  const {user, logout, setSession, refreshSession} = useAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const isKk = language === 'kk';

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const isMinor = Boolean(user?.isMinor);
  const isLawyerRole = Boolean(user && (user.role === 'LAWYER' || user.role === 'COMPANY_ADMIN'));

  const [smsInput, setSmsInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Vacancies / Directory state
  const [lawyers, setLawyers] = useState<LawyerCardData[]>([]);
  const [companies, setCompanies] = useState<CompanyCardData[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<'rating' | 'experience' | 'reviews' | 'recommended'>('rating');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [revealedCompanyPhones, setRevealedCompanyPhones] = useState<Record<string, boolean>>({});

  // Citizen "Моё дело" + Timeline
  const [userCases, setUserCases] = useState<UserCaseData[]>([]);
  const [editingDoc, setEditingDoc] = useState<GeneratedDocumentData | null>(null);
  const [eventTitleByCase, setEventTitleByCase] = useState<Record<string, string>>({});
  const [eventDueByCase, setEventDueByCase] = useState<Record<string, string>>({});

  // Lawyer private practice & vacancies & subscriptions
  const [lawyerCases, setLawyerCases] = useState<LawyerCaseData[]>([]);
  const [newCaseTitle, setNewCaseTitle] = useState('');
  const [newCaseSummary, setNewCaseSummary] = useState('');
  const [newCaseResult, setNewCaseResult] = useState<'WON' | 'LOST' | 'SETTLED'>('WON');
  const [newCaseDate, setNewCaseDate] = useState('2026-03-01');
  const [newCaseCategory, setNewCaseCategory] = useState('Гражданское право');

  const [myVacancies, setMyVacancies] = useState<VacancyData[]>([]);
  const [vacTitle, setVacTitle] = useState('');
  const [vacDesc, setVacDesc] = useState('');
  const [vacCategory, setVacCategory] = useState('Гражданское право');
  const [vacCity, setVacCity] = useState('Астана');
  const [vacPrice, setVacPrice] = useState('от 50 000 ₸');

  const [subscriptions, setSubscriptions] = useState<SubscriptionData[]>([]);
  const [subPeriod, setSubPeriod] = useState<SubscriptionPeriod>('YEARLY');
  const [subTier, setSubTier] = useState<CompanySeatsTier>('UP_TO_5');

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDirectory = async () => {
    if (isMinor) return;
    try {
      const params = new URLSearchParams();
      if (searchQ.trim()) params.set('q', searchQ.trim());
      if (cityFilter.trim()) params.set('city', cityFilter.trim());
      if (minRating > 0) params.set('minRating', String(minRating));
      params.set('sort', sortBy);

      const [lawRes, compRes] = await Promise.all([
        apiFetch<{lawyers: LawyerCardData[]}>(`/api/lawyers?${params.toString()}`),
        apiFetch<{companies: CompanyCardData[]}>('/api/companies'),
      ]);
      setLawyers(lawRes.lawyers);
      setCompanies(compRes.companies);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка загрузки каталога');
    }
  };

  const loadCases = async () => {
    if (!user) return;
    try {
      const res = await apiFetch<{cases: UserCaseData[]}>('/api/cases/my');
      setUserCases(res.cases);
    } catch {
      // ignore
    }
  };

  const loadLawyerData = async () => {
    if (!user || !isLawyerRole) return;
    try {
      const [casesRes, vacRes, subRes] = await Promise.all([
        apiFetch<{cases: LawyerCaseData[]}>('/api/lawyer/cases'),
        apiFetch<{vacancies: VacancyData[]}>('/api/lawyer/vacancies'),
        apiFetch<{subscriptions: SubscriptionData[]}>('/api/lawyer/subscription'),
      ]);
      setLawyerCases(casesRes.cases);
      setMyVacancies(vacRes.vacancies);
      setSubscriptions(subRes.subscriptions);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (activeTab === 'VACANCIES' && !isMinor) {
      void loadDirectory();
    } else if (activeTab === 'CASES' && user) {
      void loadCases();
    } else if ((activeTab === 'PRACTICE' || activeTab === 'SUBSCRIPTION') && isLawyerRole) {
      void loadLawyerData();
    }
  }, [activeTab, user?.id, isMinor, sortBy, minRating, cityFilter]);

  const toggleCompare = (lawyer: LawyerCardData) => {
    setCompareIds((prev) => {
      if (prev.includes(lawyer.id)) return prev.filter((id) => id !== lawyer.id);
      if (prev.length >= 3) return [...prev.slice(1), lawyer.id];
      return [...prev, lawyer.id];
    });
  };

  const comparedLawyers = useMemo(
    () => lawyers.filter((l) => compareIds.includes(l.id)),
    [lawyers, compareIds]
  );

  const practiceStatsData = useMemo(() => {
    const won = lawyerCases.filter((c) => c.result === 'WON').length;
    const settled = lawyerCases.filter((c) => c.result === 'SETTLED').length;
    const lost = lawyerCases.filter((c) => c.result === 'LOST').length;
    return [
      {name: t.profile.caseResultWon, count: won},
      {name: t.profile.caseResultSettled, count: settled},
      {name: t.profile.caseResultLost, count: lost},
    ];
  }, [lawyerCases, t]);

  const handleSaveEditedDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;
    setErrorMsg(null);
    try {
      await apiFetch(`/api/documents/${editingDoc.id}`, {
        method: 'PUT',
        body: editingDoc,
      });
      setEditingDoc(null);
      setStatusMsg(isKk ? 'Құжат жаңартылды' : 'Документ обновлён');
      await loadCases();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : isKk ? 'Құжатты сақтау қатесі' : 'Ошибка сохранения документа');
    }
  };

  const handleUpdateCaseStatus = async (caseId: string, nextStatus: string) => {
    try {
      await apiFetch(`/api/cases/${caseId}/status`, {
        method: 'PATCH',
        body: {status: nextStatus},
      });
      await loadCases();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка обновления статуса');
    }
  };

  const handleAddCaseEvent = async (caseId: string, e: React.FormEvent) => {
    e.preventDefault();
    const title = (eventTitleByCase[caseId] || '').trim();
    if (title.length < 2) return;
    try {
      await apiFetch(`/api/cases/${caseId}/events`, {
        method: 'POST',
        body: {
          title,
          eventType: 'DEADLINE',
          dueDate: eventDueByCase[caseId] || null,
          description: 'Пользовательская заметка / срок по делу',
        },
      });
      setEventTitleByCase((prev) => ({...prev, [caseId]: ''}));
      setEventDueByCase((prev) => ({...prev, [caseId]: ''}));
      await loadCases();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка добавления шага');
    }
  };

  const handleAddLawyerCase = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await apiFetch('/api/lawyer/cases', {
        method: 'POST',
        body: {
          title: newCaseTitle,
          summary: newCaseSummary,
          result: newCaseResult,
          date: newCaseDate,
          category: newCaseCategory,
        },
      });
      setNewCaseTitle('');
      setNewCaseSummary('');
      await loadLawyerData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка добавления дела');
    }
  };

  const handleAddVacancy = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await apiFetch('/api/lawyer/vacancies', {
        method: 'POST',
        body: {
          title: vacTitle,
          description: vacDesc,
          category: vacCategory,
          city: vacCity,
          priceLabel: vacPrice,
        },
      });
      setVacTitle('');
      setVacDesc('');
      await loadLawyerData();
      setStatusMsg(isKk ? 'Қызмет жарияланды' : 'Услуга опубликована');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : isKk ? 'Жариялау қатесі' : 'Ошибка публикации');
    }
  };

  const handlePaySubscription = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await apiFetch('/api/lawyer/subscription', {
        method: 'POST',
        body: {
          targetType: user?.role === 'COMPANY_ADMIN' ? 'LAW_COMPANY' : 'PRIVATE_LAWYER',
          period: subPeriod,
          seatsTier: subTier,
        },
      });
      setStatusMsg(t.profile.paymentSuccess);
      await refreshSession();
      await loadLawyerData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка оплаты подписки');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await apiFetch('/api/auth/account', {method: 'DELETE'});
      await logout();
      onNavigate('/');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка удаления аккаунта');
    }
  };

  if (!user && activeTab !== 'VACANCIES') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 text-left space-y-4">
        <h1 className="text-2xl font-bold tracking-[-0.01em]">{t.profile.title}</h1>
        <p className="text-base text-[#1D4ED8] dark:text-[#93C5FD]">{t.bot.guestNotice}</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/auth')}
            className="px-5 py-3 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] font-semibold cursor-pointer"
          >
            {t.home.authBtn}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('VACANCIES')}
            className="px-5 py-3 min-h-[44px] rounded-xl border border-[#14213D]/20 dark:border-white/20 font-semibold cursor-pointer"
          >
            {t.home.viewDirectoryBtn}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.01em]">
          {user ? `${user.lastName} ${user.firstName}` : t.profile.tabVacancies}
        </h1>
        {isMinor && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFF7E6] dark:bg-amber-950/30 border border-[#F5D9A0] dark:border-amber-800/40 text-xs font-semibold">
            <ShieldAlert className="w-4 h-4 text-[#B8860B]" strokeWidth={1.5} />
            <span>{t.profile.minorModeBadge}</span>
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#14213D]/10 dark:border-white/10 pb-3">
        {user && (
          <button
            type="button"
            onClick={() => setActiveTab('OVERVIEW')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer min-h-[44px] ${
              activeTab === 'OVERVIEW'
                ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]'
                : 'bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12'
            }`}
          >
            {t.profile.tabOverview}
          </button>
        )}

        {!isMinor && (
          <button
            type="button"
            onClick={() => setActiveTab('VACANCIES')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer min-h-[44px] ${
              activeTab === 'VACANCIES'
                ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]'
                : 'bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12'
            }`}
          >
            {t.profile.tabVacancies}
          </button>
        )}

        {user && (
          <button
            type="button"
            onClick={() => setActiveTab('CASES')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer min-h-[44px] ${
              activeTab === 'CASES'
                ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]'
                : 'bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12'
            }`}
          >
            {t.profile.tabCases}
          </button>
        )}

        {isLawyerRole && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('PRACTICE')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer min-h-[44px] ${
                activeTab === 'PRACTICE'
                  ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]'
                  : 'bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12'
              }`}
            >
              {t.profile.tabPractice}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('SUBSCRIPTION')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer min-h-[44px] ${
                activeTab === 'SUBSCRIPTION'
                  ? 'bg-[#B8860B] text-white'
                  : 'bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12'
              }`}
            >
              {t.profile.tabSubscription}
            </button>
          </>
        )}
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm font-bold text-emerald-800 dark:text-emerald-200">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm font-bold text-red-800 dark:text-red-200">
          {errorMsg}
        </div>
      )}

      {/* OVERVIEW TAB */}
      {activeTab === 'OVERVIEW' && user && (
        <div className="space-y-6">
          {isMinor && (
            <div className="rounded-xl border border-[#F5D9A0] dark:border-amber-800/40 bg-[#FFF7E6] dark:bg-amber-950/30 p-4 text-sm">
              {t.profile.minorModeDesc}
            </div>
          )}

          <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs font-bold uppercase opacity-60">{isKk ? 'Аты-жөні' : 'ФИО'}</div>
                <div className="mt-1 font-bold text-base">
                  {[user.lastName, user.firstName, user.middleName].filter(Boolean).join(' ')}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase opacity-60">{t.profile.ageLabel}</div>
                <div className="mt-1 font-bold text-base tabular-nums">
                  {user.age} {t.profile.yearsOld} ({user.birthDate})
                </div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase opacity-60">{t.profile.phoneLabel}</div>
                <div className="mt-1 tabular-nums font-bold flex items-center gap-2">
                  <span>{user.phone}</span>
                  {user.phoneVerified ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" strokeWidth={1.5} />
                  ) : (
                    <Clock className="w-4 h-4 text-amber-600" strokeWidth={1.5} />
                  )}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase opacity-60">{t.profile.emailLabel}</div>
                <div className="mt-1 font-bold flex items-center gap-2 min-w-0">
                  <span className="min-w-0 break-all">{user.email}</span>
                  {user.emailVerified ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={1.5} />
                  ) : (
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" strokeWidth={1.5} />
                  )}
                </div>
              </div>
            </div>

            {(!user.phoneVerified || !user.emailVerified) && (
              <div className="pt-4 border-t border-[#14213D]/10 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {!user.phoneVerified && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={smsInput}
                      onChange={(e) => setSmsInput(e.target.value)}
                      placeholder={t.auth.smsCodeLabel}
                      className="flex-1 px-3 py-1.5 border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] rounded-xl text-sm tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void apiFetch<{user: typeof user}>('/api/auth/verify-phone', {
                          method: 'POST',
                          body: {code: smsInput},
                        })
                          .then((r) => setSession(r.user))
                          .catch((e) => setErrorMsg(e.message))
                      }
                      className="px-3.5 py-1.5 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
                    >
                      SMS OK
                    </button>
                  </div>
                )}
                {!user.emailVerified && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder={t.auth.emailTokenLabel}
                      className="flex-1 px-3 py-1.5 border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] rounded-xl text-sm tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void apiFetch<{user: typeof user}>('/api/auth/verify-email', {
                          method: 'POST',
                          body: {token: emailInput},
                        })
                          .then((r) => setSession(r.user))
                          .catch((e) => setErrorMsg(e.message))
                      }
                      className="px-3.5 py-1.5 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
                    >
                      Email OK
                    </button>
                  </div>
                )}
              </div>
            )}

            {user.lawyerProfile && (
              <div className="pt-4 border-t border-[#14213D]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold">
                  {isKk ? 'Заңгерді растау мәртебесі:' : 'Статус верификации юриста:'}{' '}
                  {user.lawyerProfile.status === 'APPROVED' && (
                    <span className="text-emerald-600 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} /> {t.profile.verifiedLabel}
                    </span>
                  )}
                  {user.lawyerProfile.status === 'PENDING' && (
                    <span className="text-amber-600 inline-flex items-center gap-1">
                      <Clock className="w-4 h-4" strokeWidth={1.5} /> {t.profile.unverifiedLabel}
                    </span>
                  )}
                  {user.lawyerProfile.status === 'REJECTED' && (
                    <span className="text-red-600 inline-flex items-center gap-1">
                      <XCircle className="w-4 h-4" strokeWidth={1.5} /> {isKk ? 'Қабылданбады:' : 'Отклонено:'} {user.lawyerProfile.rejectionReason}
                    </span>
                  )}
                </div>
              </div>
            )}

            {user.id !== 'admin-root' && (
              <div className="pt-4 border-t border-[#14213D]/10 dark:border-white/10">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>{t.profile.deleteAccountBtn}</span>
                  </button>
                ) : (
                  <div className="bg-[#FEF2F2] dark:bg-red-950/35 border border-red-200 dark:border-red-800/40 rounded-xl p-3 space-y-2">
                    <p className="text-xs font-semibold text-red-900 dark:text-red-200">
                      {t.profile.deleteAccountConfirm}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDeleteAccount()}
                        className="px-3 py-1.5 min-h-[40px] rounded-xl bg-red-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        {t.profile.confirmDeleteYes}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-3 py-1.5 min-h-[40px] rounded-xl bg-white dark:bg-[#161F30] border border-[#14213D]/15 dark:border-white/15 text-xs font-semibold cursor-pointer"
                      >
                        {t.profile.cancelBtn}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VACANCIES / LAWYERS DIRECTORY TAB (18+) */}
      {activeTab === 'VACANCIES' && !isMinor && (
        <div className="space-y-6">
          {/* Soft Amber Anti-fraud warning */}
          <div className="p-4 rounded-2xl bg-[#FFF7E6] dark:bg-amber-950/30 border border-[#F5D9A0] dark:border-amber-800/40 flex items-start gap-2.5 text-xs sm:text-sm">
            <AlertTriangle className="w-4 h-4 text-[#B8860B] shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>
              <strong>{isKk ? 'Қауіпсіздік ескертпесі:' : 'Защита от мошенников:'}</strong>{' '}
              {isKk
                ? 'Платформа жеке карталарға алдын ала төлем сұрамайды. Заңгермен қызмет ақысы тек ресми шарт бойынша төленеді.'
                : 'Платформа не запрашивает предоплату на личные карты. Оплата услуг юриста производится только по договору после первичной консультации.'}
            </span>
          </div>

          <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-4 grid grid-cols-1 sm:grid-cols-5 gap-3">
            <div className="sm:col-span-2 flex gap-2">
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void loadDirectory();
                }}
                placeholder={t.profile.searchPlaceholder}
                className="flex-1 px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-sm"
              />
              <button
                type="button"
                onClick={() => void loadDirectory()}
                className="px-3.5 py-2 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] cursor-pointer"
                aria-label={isKk ? 'Іздеу' : 'Поиск'}
              >
                <Search className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="px-3 py-2 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-sm"
            >
              <option value="">{isKk ? 'Барлық қалалар' : 'Все города'}</option>
              <option value="Астана">Астана</option>
              <option value="Алматы">Алматы</option>
              <option value="Шымкент">Шымкент</option>
              <option value="Караганда">{isKk ? 'Қарағанды' : 'Караганда'}</option>
            </select>

            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="px-3 py-2 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-sm"
            >
              <option value={0}>{t.profile.allRatings}</option>
              <option value={4.5}>4.5+ ★</option>
              <option value={4}>4.0+ ★</option>
              <option value={3}>3.0+ ★</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3 py-2 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-sm"
            >
              <option value="rating">{t.profile.sortRating}</option>
              <option value="recommended">{t.profile.sortRecommended}</option>
              <option value="experience">{t.profile.sortExperience}</option>
              <option value="reviews">{t.profile.sortReviews}</option>
            </select>
          </div>

          {/* Side-by-side comparison tray */}
          {comparedLawyers.length > 0 && (
            <div className="bg-white dark:bg-[#161F30] border border-[#B8860B]/60 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5 space-y-4 overflow-x-auto">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold inline-flex items-center gap-2">
                  <GitCompare className="w-5 h-5 text-[#B8860B]" strokeWidth={1.5} />
                  <span>
                    {isKk ? `Заңгерлерді салыстыру (${comparedLawyers.length}/3)` : `Сравнение юристов (${comparedLawyers.length}/3)`}
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="text-xs font-semibold text-red-600 inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                  <span>{isKk ? 'Тазалау' : 'Очистить'}</span>
                </button>
              </div>
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#14213D]/10 dark:border-white/10">
                    <th className="py-2 pr-4 opacity-70">{isKk ? 'Көрсеткіш' : 'Параметр'}</th>
                    {comparedLawyers.map((l) => (
                      <th key={l.id} className="py-2 pr-4 font-bold">{l.fullName}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#14213D]/10 dark:divide-white/10">
                  <tr>
                    <td className="py-2 pr-4 font-semibold">{isKk ? 'Қала' : 'Город'}</td>
                    {comparedLawyers.map((l) => (
                      <td key={l.id} className="py-2 pr-4">{isKk && l.cityKk ? l.cityKk : l.city}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-semibold">{isKk ? 'Өтілі' : 'Стаж'}</td>
                    {comparedLawyers.map((l) => (
                      <td key={l.id} className="py-2 pr-4 tabular-nums">
                        {l.experienceYears} {isKk ? 'жыл' : pluralYearsRu(l.experienceYears)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-semibold">{isKk ? 'Рейтинг / Пікірлер' : 'Рейтинг / Отзывы'}</td>
                    {comparedLawyers.map((l) => (
                      <td key={l.id} className="py-2 pr-4 tabular-nums">
                        {l.isNewOnPlatform
                          ? `${t.profile.newOnPlatform} (${l.reviewsCount})`
                          : `${l.ratingAvg} ★ (${l.reviewsCount})`}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-semibold">
                      {t.profile.casesCompleted} / {t.profile.successRateLabel}
                    </td>
                    {comparedLawyers.map((l) => (
                      <td key={l.id} className="py-2 pr-4 tabular-nums text-[#B8860B] font-bold">
                        {l.casesClosedBand} ·{' '}
                        {l.winRatePercent !== null ? `${l.winRatePercent}%` : t.profile.insufficientData}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-semibold">{isKk ? 'Мамандануы' : 'Специализация'}</td>
                    {comparedLawyers.map((l) => (
                      <td key={l.id} className="py-2 pr-4">
                        {(isKk && l.specializationKk && l.specializationKk.length > 0 ? l.specializationKk : l.specialization).join(', ')}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {companies.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {companies.map((c) => {
                const companyName = isKk && c.nameKk ? c.nameKk : c.name;
                const companyCity = isKk && c.cityKk ? c.cityKk : c.city;
                const companyDesc = isKk && c.descriptionKk ? c.descriptionKk : c.description;
                const canRevealComp = Boolean(user && !isMinor && c.publicPhone);
                const isCompRevealed = Boolean(revealedCompanyPhones[c.id]);
                return (
                  <div
                    key={c.id}
                    className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <h3 className="font-bold text-sm">{companyName}</h3>
                          {c.isDemo && (
                            <span className="inline-block px-1.5 py-0.5 rounded bg-[#14213D]/6 dark:bg-white/10 text-[10px] font-medium text-[#14213D]/60 dark:text-[#F3F4F6]/65">
                              {t.profile.demoDataBadge}
                            </span>
                          )}
                        </div>
                        {c.reviewsCount < 3 ? (
                          <span className="px-2 py-0.5 rounded bg-[#14213D]/8 dark:bg-white/10 text-[11px] font-medium text-[#14213D]/75 dark:text-[#F3F4F6]/75 shrink-0">
                            {t.profile.newOnPlatform}
                          </span>
                        ) : (
                          <StarRating rating={c.ratingAvg} size={14} />
                        )}
                      </div>
                      <p className="text-xs opacity-70 tabular-nums">
                        {companyCity} · {isKk ? 'БСН' : 'БИН'} {c.bin}
                        {c.isDemo ? ` (${t.profile.demoShortTag})` : ''} · {c.lawyersCount} {t.home.lawyersCountLabel}
                      </p>
                      <p className="text-xs text-[#1D4ED8] dark:text-[#93C5FD] line-clamp-3">{companyDesc}</p>
                    </div>

                    <div className="pt-2 border-t border-[#14213D]/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="opacity-70 tabular-nums">
                        {t.profile.reviewsOnPlatform}: {c.reviewsCount}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#B8860B]" strokeWidth={1.5} />
                        {canRevealComp && isCompRevealed ? (
                          <a href={`tel:${c.publicPhone}`} className="font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline tabular-nums">
                            {c.publicPhone}
                          </a>
                        ) : (
                          <span className="font-semibold tabular-nums">{c.maskedPhone}</span>
                        )}
                        {canRevealComp && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedCompanyPhones((prev) => ({...prev, [c.id]: !prev[c.id]}))
                            }
                            aria-label={isCompRevealed ? t.profile.hidePhoneBtn : t.profile.showPhoneBtn}
                            className="p-1 rounded hover:bg-[#F7F8FA] dark:hover:bg-white/10 text-[#1D4ED8] dark:text-[#93C5FD] cursor-pointer"
                          >
                            {isCompRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-4">
            {lawyers.length === 0 ? (
              <EmptyStateIllustration
                title={isKk ? 'Іздеу бойынша заңгерлер табылмады' : 'Юристы по заданному фильтру не найдены'}
                description={
                  isKk
                    ? 'Сүзгіні немесе қаланы өзгертіп көріңіз.'
                    : 'Попробуйте изменить город, категорию права или поисковый запрос.'
                }
              />
            ) : (
              lawyers.map((lawyer) => (
                <LawyerIdCard
                  key={lawyer.id}
                  lawyer={lawyer}
                  onReviewSubmitted={() => void loadDirectory()}
                  isCompared={compareIds.includes(lawyer.id)}
                  onToggleCompare={toggleCompare}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* CITIZEN "МОЁ ДЕЛО" TAB WITH TIMELINE */}
      {activeTab === 'CASES' && user && (
        <div className="space-y-5">
          <h2 className="text-xl font-bold tracking-[-0.01em]">{t.profile.myCasesTitle}</h2>
          {userCases.length === 0 ? (
            <EmptyStateIllustration
              title={t.profile.myCasesEmpty}
              description={
                isKk
                  ? 'Алғашқы істі бастау үшін ЖИ-боттан кеңес алыңыз немесе құжат үлгісін сақтаңыз.'
                  : 'Задайте вопрос ИИ-помощнику или сохраните шаблон документа, чтобы сформировать дело и сроки.'
              }
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('/bot')}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
                >
                  {isKk ? 'ЖИ-ботпен талдау' : 'Разобрать с ИИ-помощником'}
                </button>
              }
            />
          ) : (
            userCases.map((c) => (
              <div key={c.id} className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold tracking-[-0.01em]">{c.title}</h3>
                    <span className="text-xs tabular-nums text-[#1D4ED8] dark:text-[#93C5FD]">
                      {localizeLegalCategory(c.category, isKk)} · {new Date(c.createdAt).toLocaleDateString(isKk ? 'kk-KZ' : 'ru-KZ')}
                    </span>
                  </div>
                  <select
                    value={c.status}
                    onChange={(e) => void handleUpdateCaseStatus(c.id, e.target.value)}
                    className="px-3 py-1.5 min-h-[40px] rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-xs font-semibold"
                  >
                    <option value="OPEN">{isKk ? 'OPEN — Ашық' : 'OPEN — Открыто'}</option>
                    <option value="DRAFT_READY">{isKk ? 'DRAFT_READY — Құжат дайын' : 'DRAFT_READY — Готов документ'}</option>
                    <option value="SENT_TO_LAWYER">{isKk ? 'SENT_TO_LAWYER — Заңгерге жіберілді' : 'SENT_TO_LAWYER — Передано юристу'}</option>
                    <option value="CLOSED">{isKk ? 'CLOSED — Аяқталды' : 'CLOSED — Завершено'}</option>
                  </select>
                </div>

                <p className="text-sm opacity-85">{c.summary}</p>

                {/* Vertical Timeline */}
                <div className="bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/10 dark:border-white/10 rounded-xl p-4 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#B8860B] inline-flex items-center gap-1.5">
                    <CalendarClock className="w-4 h-4" strokeWidth={1.5} />
                    <span>{isKk ? 'Іс хронологиясы (Timeline)' : 'Хронология и сроки дела (Timeline)'}</span>
                  </div>

                  {c.events && c.events.length > 0 && (
                    <ol className="border-l-2 border-[#B8860B]/60 ml-2 pl-4 space-y-2.5">
                      {c.events.map((ev) => (
                        <li key={ev.id} className="relative text-xs">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#B8860B] absolute -left-[21px] top-1" />
                          <div className="font-semibold">
                            {ev.title}{' '}
                            {ev.dueDate && (
                              <span className="ml-2 tabular-nums text-red-600 dark:text-red-400">
                                ({isKk ? 'Мерзімі' : 'Срок'}: {ev.dueDate})
                              </span>
                            )}
                          </div>
                          <div className="opacity-65 tabular-nums">
                            {new Date(ev.createdAt).toLocaleString(isKk ? 'kk-KZ' : 'ru-KZ')}
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}

                  <form onSubmit={(e) => void handleAddCaseEvent(c.id, e)} className="flex flex-wrap gap-2 pt-1">
                    <input
                      type="text"
                      value={eventTitleByCase[c.id] || ''}
                      onChange={(e) => setEventTitleByCase({...eventTitleByCase, [c.id]: e.target.value})}
                      placeholder={isKk ? 'Жаңа қадам / еске салғыш...' : 'Добавить шаг или напоминание (напр. Отправлено через eOtinish)...'}
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-xs"
                    />
                    <input
                      type="date"
                      value={eventDueByCase[c.id] || ''}
                      onChange={(e) => setEventDueByCase({...eventDueByCase, [c.id]: e.target.value})}
                      className="px-2.5 py-1.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-xs tabular-nums"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 min-h-[40px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
                    >
                      + {isKk ? 'Қосу' : 'Добавить'}
                    </button>
                  </form>
                </div>

                {/* Documents inside case */}
                {c.documents.map((doc) => (
                  <div key={doc.id} className="bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/10 dark:border-white/10 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold uppercase text-[#B8860B]">{localizeDocumentType(doc.type, isKk)}</span>
                        <h4 className="text-sm font-bold">{doc.title}</h4>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingDoc(editingDoc?.id === doc.id ? null : doc)}
                          className="px-3 py-1.5 min-h-[40px] rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-xs font-semibold cursor-pointer"
                        >
                          {t.profile.editDocBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void apiDownloadFile(`/api/documents/${doc.id}/export`, {format: 'pdf', language}, `${doc.type}.pdf`).catch(
                              (e) => setErrorMsg(e.message)
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[40px] rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void apiDownloadFile(`/api/documents/${doc.id}/export`, {format: 'docx', language}, `${doc.type}.docx`).catch(
                              (e) => setErrorMsg(e.message)
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[40px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>DOCX</span>
                        </button>
                      </div>
                    </div>

                    {editingDoc?.id === doc.id && (
                      <form onSubmit={(e) => void handleSaveEditedDoc(e)} className="space-y-2.5 pt-2 border-t border-[#14213D]/10 dark:border-white/10">
                        <input
                          type="text"
                          value={editingDoc.recipient}
                          onChange={(e) => setEditingDoc({...editingDoc, recipient: e.target.value})}
                          className="w-full px-2.5 py-1.5 text-sm border border-[#14213D]/15 dark:border-white/15 rounded-xl bg-white dark:bg-[#161F30]"
                          placeholder={isKk ? 'Кімге' : 'Кому'}
                        />
                        <textarea
                          rows={3}
                          value={editingDoc.facts}
                          onChange={(e) => setEditingDoc({...editingDoc, facts: e.target.value})}
                          className="w-full px-2.5 py-1.5 text-sm border border-[#14213D]/15 dark:border-white/15 rounded-xl bg-white dark:bg-[#161F30]"
                        />
                        <textarea
                          rows={2}
                          value={editingDoc.request}
                          onChange={(e) => setEditingDoc({...editingDoc, request: e.target.value})}
                          className="w-full px-2.5 py-1.5 text-sm border border-[#14213D]/15 dark:border-white/15 rounded-xl bg-white dark:bg-[#161F30]"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-xs font-semibold cursor-pointer"
                        >
                          {t.profile.saveDocBtn}
                        </button>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      )}

      {/* LAWYER PRIVATE PRACTICE + RECHARTS + VACANCY PUBLISHING */}
      {activeTab === 'PRACTICE' && isLawyerRole && (
        <div className="space-y-8">
          <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#B8860B]" strokeWidth={1.5} />
              <h2 className="text-xl font-bold tracking-[-0.01em]">{t.profile.lawyerPracticeTitle}</h2>
            </div>
            <p className="text-sm text-[#1D4ED8] dark:text-[#93C5FD]">{t.profile.lawyerPracticeNotice}</p>

            {/* Recharts Private Practice Chart */}
            {lawyerCases.length > 0 && (
              <div className="h-52 w-full bg-[#F7F8FA] dark:bg-[#0F1623] rounded-xl p-3 border border-[#14213D]/10 dark:border-white/10">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={practiceStatsData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" tick={{fontSize: 12}} />
                    <YAxis allowDecimals={false} tick={{fontSize: 11}} />
                    <Tooltip />
                    <Bar dataKey="count" name={isKk ? 'Істер саны' : 'Количество дел'} fill="#B8860B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <form onSubmit={(e) => void handleAddLawyerCase(e)} className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F7F8FA] dark:bg-[#0F1623] p-4 rounded-xl border border-[#14213D]/10 dark:border-white/10">
              <input
                type="text"
                value={newCaseTitle}
                onChange={(e) => setNewCaseTitle(e.target.value)}
                placeholder={isKk ? 'Іс атауы' : 'Название дела'}
                required
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-sm"
              />
              <select
                value={newCaseResult}
                onChange={(e) => setNewCaseResult(e.target.value as 'WON' | 'LOST' | 'SETTLED')}
                className="px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-sm"
              >
                <option value="WON">{t.profile.caseResultWon}</option>
                <option value="SETTLED">{t.profile.caseResultSettled}</option>
                <option value="LOST">{t.profile.caseResultLost}</option>
              </select>
              <input
                type="text"
                value={newCaseCategory}
                onChange={(e) => setNewCaseCategory(e.target.value)}
                placeholder={isKk ? 'Санат' : 'Категория'}
                required
                className="px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-sm"
              />
              <input
                type="date"
                value={newCaseDate}
                onChange={(e) => setNewCaseDate(e.target.value)}
                required
                className="px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-sm tabular-nums"
              />
              <button
                type="submit"
                className="px-4 py-2 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={1.5} />
                <span>{t.profile.addCaseBtn}</span>
              </button>
              <textarea
                rows={2}
                value={newCaseSummary}
                onChange={(e) => setNewCaseSummary(e.target.value)}
                placeholder={isKk ? 'Істің қысқаша сипаттамасы және нәтижесі...' : 'Краткое описание и итог дела...'}
                required
                className="sm:col-span-3 px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-sm"
              />
            </form>

            <div className="space-y-2.5">
              {lawyerCases.map((lc) => (
                <div key={lc.id} className="border border-[#14213D]/10 dark:border-white/10 rounded-xl p-3.5 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm">{lc.title}</span>
                      <span className="text-xs tabular-nums text-[#1D4ED8] dark:text-[#93C5FD]">
                        {lc.result} · {localizeLegalCategory(lc.category, isKk)} · {lc.date}
                      </span>
                    </div>
                    <p className="mt-1 text-xs opacity-80">{lc.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void apiFetch(`/api/lawyer/cases/${lc.id}`, {method: 'DELETE'}).then(() => loadLawyerData())
                    }
                    className="p-1.5 opacity-60 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-4">
            <h2 className="text-xl font-bold tracking-[-0.01em]">{t.profile.publishVacancyTitle}</h2>
            {user?.lawyerProfile?.status !== 'APPROVED' ? (
              <p className="text-sm font-semibold text-amber-600">{t.profile.vacancyNeedsApproval}</p>
            ) : !user?.lawyerProfile?.hasActiveSubscription && !user?.company?.hasActiveSubscription ? (
              <p className="text-sm font-semibold text-[#1D4ED8] dark:text-[#93C5FD]">{t.profile.vacancyNeedsSub}</p>
            ) : (
              <form onSubmit={(e) => void handleAddVacancy(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F7F8FA] dark:bg-[#0F1623] p-4 rounded-xl border border-[#14213D]/10 dark:border-white/10">
                <input
                  type="text"
                  value={vacTitle}
                  onChange={(e) => setVacTitle(e.target.value)}
                  placeholder={isKk ? 'Қызмет / вакансия атауы' : 'Заголовок услуги / вакансии'}
                  required
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-sm"
                />
                <input
                  type="text"
                  value={vacCategory}
                  onChange={(e) => setVacCategory(e.target.value)}
                  placeholder={isKk ? 'Құқық саласы' : 'Отрасль права'}
                  required
                  className="px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-sm"
                />
                <input
                  type="text"
                  value={vacCity}
                  onChange={(e) => setVacCity(e.target.value)}
                  placeholder={isKk ? 'Қала' : 'Город'}
                  required
                  className="px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-sm"
                />
                <input
                  type="text"
                  value={vacPrice}
                  onChange={(e) => setVacPrice(e.target.value)}
                  placeholder={isKk ? 'Құны (мыс. 50 000 ₸ бастап)' : 'Стоимость (напр. от 50 000 ₸)'}
                  required
                  className="px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-sm tabular-nums"
                />
                <button
                  type="submit"
                  className="px-4 py-2 min-h-[44px] rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                >
                  {isKk ? 'Жариялау' : 'Опубликовать'}
                </button>
                <textarea
                  rows={2}
                  value={vacDesc}
                  onChange={(e) => setVacDesc(e.target.value)}
                  placeholder={isKk ? 'Қызмет сипаттамасы...' : 'Описание услуги...'}
                  required
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-sm"
                />
              </form>
            )}

            <div className="space-y-2">
              {myVacancies.map((v) => (
                <div key={v.id} className="border border-[#14213D]/10 dark:border-white/10 rounded-xl p-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold">{isKk && v.titleKk ? v.titleKk : v.title}</div>
                    <div className="text-xs opacity-70 tabular-nums">
                      {isKk && v.categoryKk ? v.categoryKk : v.category} · {isKk && v.cityKk ? v.cityKk : v.city} · {v.priceLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void apiFetch(`/api/lawyer/vacancies/${v.id}`, {method: 'DELETE'}).then(() => loadLawyerData())
                    }
                    className="p-1.5 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SUBSCRIPTION TAB */}
      {activeTab === 'SUBSCRIPTION' && isLawyerRole && (
        <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-5">
          <div className="flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-[#B8860B]" strokeWidth={1.5} />
            <h2 className="text-xl font-bold tracking-[-0.01em]">{t.profile.subscriptionTitle}</h2>
          </div>

          {subscriptions
            .filter((s) => s.status === 'ACTIVE')
            .map((sub) => (
              <div key={sub.id} className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 text-sm text-emerald-900 dark:text-emerald-200 font-semibold tabular-nums">
                {t.profile.subscriptionActiveUntil}: {new Date(sub.endsAt).toLocaleDateString(isKk ? 'kk-KZ' : 'ru-KZ')} ({sub.seatsTier},{' '}
                {sub.priceKzt.toLocaleString(isKk ? 'kk-KZ' : 'ru-KZ')} ₸)
              </div>
            ))}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSubPeriod('MONTHLY')}
              className={`px-4 py-2 min-h-[44px] rounded-xl text-sm font-semibold border cursor-pointer ${
                subPeriod === 'MONTHLY'
                  ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] border-transparent'
                  : 'bg-[#F7F8FA] dark:bg-[#0F1623] border-[#14213D]/15 dark:border-white/15'
              }`}
            >
              {t.profile.monthlyLabel}
            </button>
            <button
              type="button"
              onClick={() => setSubPeriod('YEARLY')}
              className={`px-4 py-2 min-h-[44px] rounded-xl text-sm font-semibold border cursor-pointer ${
                subPeriod === 'YEARLY'
                  ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] border-transparent'
                  : 'bg-[#F7F8FA] dark:bg-[#0F1623] border-[#14213D]/15 dark:border-white/15'
              }`}
            >
              {t.profile.yearlyLabel} ({t.profile.yearlyDiscount})
            </button>
          </div>

          {user?.role === 'COMPANY_ADMIN' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.values(COMPANY_SEAT_TIERS).map((tierOpt) => {
                const price = subPeriod === 'YEARLY' ? tierOpt.yearlyKzt : tierOpt.monthlyKzt;
                return (
                  <button
                    key={tierOpt.tier}
                    type="button"
                    onClick={() => setSubTier(tierOpt.tier)}
                    className={`text-left p-4 rounded-2xl border cursor-pointer ${
                      subTier === tierOpt.tier ? 'border-[#B8860B] ring-1 ring-[#B8860B] bg-[#F5B301]/10' : 'border-[#14213D]/12 dark:border-white/12'
                    }`}
                  >
                    <div className="text-sm font-bold">
                      {isKk ? `${tierOpt.seatsLimit} заңгерге дейін` : `До ${tierOpt.seatsLimit} юристов`}
                    </div>
                    <div className="mt-1 text-lg font-bold text-[#1D4ED8] dark:text-[#93C5FD] tabular-nums">
                      {price.toLocaleString(isKk ? 'kk-KZ' : 'ru-KZ')} ₸
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-2xl border border-[#B8860B] ring-1 ring-[#B8860B] bg-[#F5B301]/10">
              <div className="text-sm font-semibold">{t.auth.privateLawyer}</div>
              <div className="mt-1 text-2xl font-bold text-[#1D4ED8] dark:text-[#93C5FD] tabular-nums">
                {PRIVATE_LAWYER_PLANS[subPeriod].priceKzt.toLocaleString(isKk ? 'kk-KZ' : 'ru-KZ')} ₸
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handlePaySubscription()}
            className="px-6 py-3 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] font-semibold hover:opacity-90 cursor-pointer"
          >
            {t.profile.payBtn}
          </button>
        </div>
      )}
    </div>
  );
}
