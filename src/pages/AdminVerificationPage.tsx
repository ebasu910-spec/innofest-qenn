import {useEffect, useState} from 'react';
import {
  BarChart3,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  MessageSquareWarning,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiFetch, buildApiHeaders} from '../lib/api.ts';
import type {AdminAnalyticsData, AdminVerificationApplication} from '../shared/types.ts';

const PIE_COLORS = ['#14213D', '#B8860B', '#1D4ED8', '#059669'];

export function AdminVerificationPage() {
  const {t} = useI18n();
  const {setSession, refreshSession} = useAuth();

  const [configured, setConfigured] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [activeSection, setActiveSection] = useState<'APPS' | 'ANALYTICS' | 'REVIEWS' | 'COMPLAINTS'>('APPS');
  const [filter, setFilter] = useState<'PENDING' | 'ALL'>('PENDING');
  const [applications, setApplications] = useState<AdminVerificationApplication[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalyticsData | null>(null);
  const [reasonByUser, setReasonByUser] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{url: string; mime: string; name: string} | null>(null);

  const loadStatusAndApps = async () => {
    try {
      const status = await apiFetch<{configured: boolean; isAdmin: boolean}>('/api/admin/status');
      setConfigured(status.configured);
      setIsAdmin(status.isAdmin);
      if (status.isAdmin) {
        const [appsRes, analyticsRes] = await Promise.all([
          apiFetch<{applications: AdminVerificationApplication[]}>('/api/admin/applications'),
          apiFetch<{analytics: AdminAnalyticsData}>('/api/admin/analytics'),
        ]);
        setApplications(appsRes.applications);
        setAnalytics(analyticsRes.analytics);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStatusAndApps();
  }, []);

  const handleBootstrapOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const endpoint = configured ? '/api/admin/login' : '/api/admin/bootstrap';
      const res = await apiFetch<{token: string}>(endpoint, {
        method: 'POST',
        body: {passcode},
      });
      setSession(
        {
          id: 'admin-root',
          role: 'ADMIN',
          firstName: 'Администратор',
          lastName: 'Системы',
          middleName: '',
          birthDate: '1985-01-01',
          age: 40,
          isMinor: false,
          phone: '+77000000000',
          email: 'admin@zakon.kz',
          phoneVerified: true,
          emailVerified: true,
          language: 'ru',
          createdAt: new Date().toISOString(),
        },
        res.token
      );
      setPasscode('');
      await refreshSession();
      await loadStatusAndApps();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Неверный пароль');
    }
  };

  const handleOpenDocument = async (docId: string, originalName: string, mimeType: string) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/documents/${docId}`, {
        credentials: 'include',
        headers: buildApiHeaders(undefined, true),
      });
      if (!res.ok) throw new Error('Не удалось загрузить документ');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setPreviewDoc({url, mime: mimeType, name: originalName});
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка просмотра документа');
    }
  };

  const closePreview = () => {
    if (previewDoc) {
      URL.revokeObjectURL(previewDoc.url);
    }
    setPreviewDoc(null);
  };

  const handleDecision = async (userId: string, decision: 'APPROVED' | 'REJECTED') => {
    setErrorMsg(null);
    try {
      await apiFetch(`/api/admin/applications/${userId}/decision`, {
        method: 'POST',
        body: {
          decision,
          reason: reasonByUser[userId] || '',
        },
      });
      await loadStatusAndApps();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка сохранения решения');
    }
  };

  const toggleReviewModeration = async (reviewId: string, nextStatus: 'APPROVED' | 'HIDDEN') => {
    try {
      await apiFetch(`/api/admin/reviews/${reviewId}/moderation`, {
        method: 'POST',
        body: {status: nextStatus},
      });
      await loadStatusAndApps();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка модерации отзыва');
    }
  };

  if (loading) {
    return <div className="max-w-4xl mx-auto px-4 py-12 text-sm">Загрузка...</div>;
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <form
          onSubmit={(e) => void handleBootstrapOrLogin(e)}
          className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#B8860B]" strokeWidth={1.5} />
            <h1 className="text-xl font-bold tracking-[-0.01em]">{configured ? t.admin.loginTitle : t.admin.setupTitle}</h1>
          </div>
          {!configured && <p className="text-sm text-[#1D4ED8] dark:text-[#93C5FD]">{t.admin.setupDesc}</p>}
          {errorMsg && <p className="text-sm font-semibold text-red-600">{errorMsg}</p>}
          <label className="block">
            <span className="text-sm font-semibold">{t.admin.passcodeLabel}</span>
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              minLength={configured ? 1 : 8}
              required
              className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
            />
          </label>
          <button
            type="submit"
            className="w-full py-3 min-h-[44px] rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] font-semibold cursor-pointer"
          >
            {configured ? t.admin.loginBtn : t.admin.setupBtn}
          </button>
        </form>
      </div>
    );
  }

  const filtered = applications.filter((a) => {
    if (filter === 'ALL') return true;
    return a.lawyerProfile?.status === 'PENDING' || a.company?.status === 'PENDING';
  });

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.01em]">{t.admin.title}</h1>
        <div className="flex flex-wrap gap-2">
          {[
            {id: 'APPS' as const, label: 'Заявки юристов', icon: ShieldCheck},
            {id: 'ANALYTICS' as const, label: 'Аналитика', icon: BarChart3},
            {id: 'REVIEWS' as const, label: 'Модерация отзывов', icon: Eye},
            {id: 'COMPLAINTS' as const, label: 'Жалобы на ИИ', icon: MessageSquareWarning},
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer ${
                  activeSection === tab.id
                    ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]'
                    : 'bg-white dark:bg-[#161F30] border border-[#14213D]/12 dark:border-white/12'
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={1.5} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm font-bold text-red-800 dark:text-red-200">
          {errorMsg}
        </div>
      )}

      {/* 1. APPLICATIONS */}
      {activeSection === 'APPS' && (
        <div className="space-y-4">
          <div className="inline-flex rounded-xl border border-[#14213D]/12 dark:border-white/12 bg-white dark:bg-[#161F30] p-1">
            <button
              type="button"
              onClick={() => setFilter('PENDING')}
              className={`px-3.5 py-1.5 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
                filter === 'PENDING' ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]' : ''
              }`}
            >
              {t.admin.pendingTab}
            </button>
            <button
              type="button"
              onClick={() => setFilter('ALL')}
              className={`px-3.5 py-1.5 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
                filter === 'ALL' ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D]' : ''
              }`}
            >
              {t.admin.allTab}
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 text-sm opacity-75">
              {t.admin.noApplications}
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map((app) => {
                const status = app.company?.status || app.lawyerProfile?.status || 'PENDING';
                return (
                  <div key={app.userId} className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-bold tracking-[-0.01em]">{app.fullName}</h2>
                        <p className="text-xs opacity-75 tabular-nums">
                          {app.email} · {app.phone} · {app.role}
                        </p>
                        {app.company && (
                          <p className="mt-1 text-sm font-semibold text-[#1D4ED8] dark:text-[#93C5FD] tabular-nums">
                            {app.company.name} (БИН {app.company.bin})
                          </p>
                        )}
                        {app.lawyerProfile && (
                          <p className="mt-1 text-xs opacity-80 tabular-nums">
                            {app.lawyerProfile.city} · Стаж {app.lawyerProfile.experienceYears} л. · Лицензия:{' '}
                            {app.lawyerProfile.licenseNumber || '—'} · {app.lawyerProfile.specialization.join(', ')}
                          </p>
                        )}
                      </div>
                      <span
                        className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                          status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : status === 'REJECTED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {app.documents.map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => void handleOpenDocument(doc.id, doc.originalName, doc.mimeType)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-xl border border-[#1D4ED8]/30 bg-[#F7F8FA] dark:bg-[#0F1623] text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>
                            {t.admin.viewDocBtn}: {doc.originalName}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-[#14213D]/10 dark:border-white/10 flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        value={reasonByUser[app.userId] || ''}
                        onChange={(e) => setReasonByUser({...reasonByUser, [app.userId]: e.target.value})}
                        placeholder={t.admin.reasonPlaceholder}
                        className="flex-1 px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 text-sm bg-[#F7F8FA] dark:bg-[#0F1623]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleDecision(app.userId, 'APPROVED')}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t.admin.approveBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDecision(app.userId, 'REJECTED')}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-red-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>{t.admin.rejectBtn}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. ANALYTICS DASHBOARD */}
      {activeSection === 'ANALYTICS' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
            <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5">
              <div className="text-xs font-semibold uppercase text-[#B8860B]">Запросов к ИИ-боту</div>
              <div className="text-3xl font-bold mt-1">{analytics.totalQueries}</div>
            </div>
            <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5">
              <div className="text-xs font-semibold uppercase text-[#1D4ED8] dark:text-[#93C5FD]">Создано документов</div>
              <div className="text-3xl font-bold mt-1">{analytics.totalDocuments}</div>
            </div>
            <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5">
              <div className="text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-400">Конверсия запрос → документ</div>
              <div className="text-3xl font-bold mt-1">{analytics.conversionRatePercent}%</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5 space-y-3">
              <h2 className="text-sm font-bold">Динамика обращений по дням</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.dailyUsers}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" tick={{fontSize: 11}} />
                    <YAxis tick={{fontSize: 11}} />
                    <Tooltip />
                    <Line type="monotone" dataKey="queries" name="Запросы" stroke="#B8860B" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="users" name="Пользователи" stroke="#1D4ED8" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5 space-y-3">
              <h2 className="text-sm font-bold">Популярные категории права</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.topCategories}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="category" tick={{fontSize: 10}} />
                    <YAxis tick={{fontSize: 11}} />
                    <Tooltip />
                    <Bar dataKey="count" name="Обращений" fill="#14213D" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-5 space-y-3">
              <h2 className="text-sm font-bold">Распределение языков (RU / KK)</h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics.languageSplit} dataKey="count" nameKey="language" cx="50%" cy="50%" outerRadius={78} label>
                      {analytics.languageSplit.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. REVIEW MODERATION */}
      {activeSection === 'REVIEWS' && analytics && (
        <div className="space-y-3">
          {analytics.recentReviews.map((rev) => (
            <div key={rev.id} className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-3xl">
                <div className="text-xs font-semibold tabular-nums">
                  {rev.authorName} · {rev.rating}★ · <span className="text-[#B8860B]">{rev.caseCategory}</span> ·{' '}
                  <span className={rev.moderationStatus === 'HIDDEN' ? 'text-red-600' : 'text-emerald-600'}>
                    {rev.moderationStatus || 'APPROVED'}
                  </span>
                </div>
                <p className="text-sm opacity-85">{rev.text}</p>
              </div>
              <div className="flex gap-2">
                {rev.moderationStatus === 'HIDDEN' ? (
                  <button
                    type="button"
                    onClick={() => void toggleReviewModeration(rev.id, 'APPROVED')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[40px] rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Показать</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void toggleReviewModeration(rev.id, 'HIDDEN')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[40px] rounded-xl bg-red-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Скрыть</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. BOT FEEDBACK COMPLAINTS */}
      {activeSection === 'COMPLAINTS' && analytics && (
        <div className="space-y-3">
          {analytics.feedbackComplaints.length === 0 ? (
            <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 text-sm opacity-75">
              Жалоб на ответы ИИ-бота пока нет.
            </div>
          ) : (
            analytics.feedbackComplaints.map((item) => (
              <div key={item.id} className="bg-white dark:bg-[#161F30] border border-red-500/30 rounded-2xl p-4 space-y-1.5">
                <div className="text-xs tabular-nums opacity-65">
                  {new Date(item.createdAt).toLocaleString('ru-KZ')} · {item.vote}
                </div>
                <div className="text-sm font-semibold">Вопрос: {item.questionText || '—'}</div>
                <div className="text-xs text-red-700 dark:text-red-300 font-semibold">Комментарий: {item.comment || 'Дизлайк без текста'}</div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Document Viewer Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#161F30] rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden border border-[#14213D]/12 dark:border-white/12">
            <div className="p-3.5 border-b border-[#14213D]/10 dark:border-white/10 flex items-center justify-between">
              <span className="font-semibold text-sm">{previewDoc.name}</span>
              <button
                type="button"
                onClick={closePreview}
                className="p-1.5 rounded-lg hover:bg-[#14213D]/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-[#F7F8FA] dark:bg-[#0F1623] flex items-center justify-center">
              {previewDoc.mime === 'application/pdf' ? (
                <iframe src={previewDoc.url} title={previewDoc.name} className="w-full h-[70vh] rounded border" />
              ) : (
                <img src={previewDoc.url} alt={previewDoc.name} className="max-w-full max-h-[70vh] rounded object-contain" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
