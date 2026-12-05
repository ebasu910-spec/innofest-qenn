import {useEffect, useState} from 'react';
import {Award, BookOpen, CheckCircle2, FileDown, Sparkles} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiDownloadFile, apiFetch} from '../lib/api.ts';
import {ACADEMY_LESSONS} from '../shared/academyAndMapSeed.ts';
import type {LegalPassportData} from '../shared/types.ts';
import type {AppRoute} from '../components/Header.tsx';

interface AcademyPageProps {
  onNavigate: (path: AppRoute) => void;
}

export function AcademyAndPassportPage({onNavigate}: AcademyPageProps) {
  const {language} = useI18n();
  const {user} = useAuth();
  const isKk = language === 'kk';

  const [passport, setPassport] = useState<LegalPassportData | null>(null);
  const [activeLessonId, setActiveLessonId] = useState(ACADEMY_LESSONS[0].id);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [quizResult, setQuizResult] = useState<'CORRECT' | 'WRONG' | null>(null);
  const [busyExport, setBusyExport] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const loadPassport = async () => {
    if (!user || user.id === 'admin-root') return;
    try {
      const res = await apiFetch<{passport: LegalPassportData | null}>('/api/passport');
      setPassport(res.passport);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadPassport();
  }, [user]);

  const activeLesson = ACADEMY_LESSONS.find((l) => l.id === activeLessonId) || ACADEMY_LESSONS[0];

  const handleAnswerQuiz = async (idx: number) => {
    setSelectedChoice(idx);
    const correct = idx === activeLesson.quiz.correctIndex;
    setQuizResult(correct ? 'CORRECT' : 'WRONG');
    if (correct && user && user.id !== 'admin-root') {
      try {
        await apiFetch<{passport: LegalPassportData}>('/api/passport/event', {
          method: 'POST',
          body: {action: 'COMPLETE_LESSON', itemId: activeLesson.id},
        });
        const res = await apiFetch<{passport: LegalPassportData}>('/api/passport/event', {
          method: 'POST',
          body: {action: 'PASS_QUIZ', itemId: activeLesson.id},
        });
        setPassport(res.passport);
      } catch {
        // ignore
      }
    }
  };

  const downloadPassportPdf = async () => {
    if (!user) {
      onNavigate('/auth');
      return;
    }
    setExportError(null);
    setBusyExport(true);
    try {
      await apiDownloadFile('/api/passport/export', {language}, 'legal-passport-rk.pdf');
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : isKk
          ? 'PDF жүктеу қатесі'
          : 'Ошибка скачивания PDF'
      );
    } finally {
      setBusyExport(false);
    }
  };

  const levelLabels: Record<string, {ru: string; kk: string}> = {
    NOVICE: {ru: 'Уровень 1 — Новичок', kk: '1-деңгей — Жаңадан бастаушы'},
    SCHOLAR: {ru: 'Уровень 2 — Знаток', kk: '2-деңгей — Білгір'},
    DEFENDER: {ru: 'Уровень 3 — Защитник', kk: '3-деңгей — Қорғаушы'},
    EXPERT: {ru: 'Уровень 4 — Эксперт', kk: '4-деңгей — Сарапшы'},
  };

  const badgeLabels: Record<string, {ru: string; kk: string}> = {
    FIRST_STEP: {ru: 'Первый шаг', kk: 'Алғашқы қадам'},
    CONSTITUTION_READER: {ru: 'Читатель Конституции', kk: 'Конституция оқырманы'},
    LAW_SCHOLAR: {ru: 'Выпускник Академии', kk: 'Академия түлегі'},
    QUIZ_STARTER: {ru: 'Знаток права', kk: 'Құқық білгірі'},
    RIGHTS_DEFENDER: {ru: 'Практик документов', kk: 'Құжат шебері'},
    YOUNG_CITIZEN: {ru: 'Юный гражданин РК', kk: 'Жас азамат'},
  };

  const xpPercent = passport
    ? Math.min(100, Math.round((passport.xp / Math.max(100, passport.nextLevelXp)) * 100))
    : 20;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      <section className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.01em]">
          {isKk ? 'Құқықтық академия және Цифрлық паспорт' : 'Правовая Академия и Цифровой паспорт'}
        </h1>
        <p className="text-sm sm:text-base text-[#14213D]/75 dark:text-[#F3F4F6]/75 max-w-3xl">
          {isKk
            ? '«Конституция — Қазақстан халқының құқықтық паспорты». Сабақтарды өтіңіз, XP жинаңыз және A5 PDF сертификатын жүктеңіз.'
            : 'Пройдите короткие интерактивные уроки, ответьте на вопросы и получите именной Правовой паспорт гражданина РК в PDF.'}
        </p>
      </section>

      {/* Section 2: Legal Passport Card */}
      <section className="rounded-[20px] bg-[#14213D] text-white p-6 sm:p-8 border border-[#B8860B]/40 shadow-[0_12px_36px_rgba(20,33,61,0.16)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F5B301]">
            <Award className="w-4 h-4" strokeWidth={1.5} />
            <span>{isKk ? 'ҚР АЗАМАТЫНЫҢ ЦИФРЛЫҚ ҚҰҚЫҚТЫҚ ПАСПОРТЫ' : 'ЦИФРОВОЙ ПРАВОВОЙ ПАСПОРТ ГРАЖДАНИНА РК'}</span>
          </div>

          {user && passport ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.01em]">{passport.fullName}</h2>
                <span className="text-sm tabular-nums font-semibold text-[#F5B301]">
                  {isKk ? levelLabels[passport.levelCode].kk : levelLabels[passport.levelCode].ru}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold tabular-nums">
                  <span>{passport.xp} XP</span>
                  <span>{passport.nextLevelXp} XP</span>
                </div>
                <div className="h-3 rounded-full bg-white/15 overflow-hidden">
                  <div className="h-full bg-[#F5B301] rounded-full transition-all" style={{width: `${xpPercent}%`}} />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {passport.badges.map((b) => (
                  <span key={b} className="px-3 py-1 rounded-lg bg-white/10 border border-[#F5B301]/40 text-xs font-bold text-[#F5B301]">
                    ★ {badgeLabels[b] ? (isKk ? badgeLabels[b].kk : badgeLabels[b].ru) : b}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <h2 className="text-xl font-extrabold">
                {isKk ? 'Прогресті сақтау және PDF алу үшін аккаунтқа кіріңіз' : 'Войдите, чтобы сохранять прогресс и скачать именной Правовой паспорт'}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/auth')}
                className="px-5 py-2.5 rounded-xl bg-[#F5B301] text-[#14213D] text-xs font-extrabold cursor-pointer"
              >
                {isKk ? 'Кіру / Тіркелу' : 'Войти / Регистрация'}
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white/10 rounded-xl p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3 text-center tabular-nums">
            <div className="p-2.5 rounded-lg bg-white/5">
              <div className="text-2xl font-extrabold text-[#F5B301]">{passport?.articlesRead ?? 0}</div>
              <div className="text-[11px] opacity-80">{isKk ? 'Бап оқылды' : 'Статей прочитано'}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-white/5">
              <div className="text-2xl font-extrabold text-[#F5B301]">{passport?.lessonsCompleted ?? 0}</div>
              <div className="text-[11px] opacity-80">{isKk ? 'Сабақ өтті' : 'Уроков пройдено'}</div>
            </div>
          </div>
          {user && (
            <>
              <button
                type="button"
                disabled={busyExport}
                onClick={() => void downloadPassportPdf()}
                className="w-full py-2.5 rounded-xl bg-[#F5B301] hover:bg-[#e5a800] text-[#14213D] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FileDown className="w-4 h-4" />
                <span>{isKk ? 'Паспортты PDF жүктеу' : 'Скачать Правовой паспорт (PDF)'}</span>
              </button>
              {exportError && <p className="text-xs font-semibold text-red-300">{exportError}</p>}
            </>
          )}
        </div>
      </section>

      {/* Section 3: Interactive Academy Lessons & Quizzes */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-2.5">
          <h2 className="text-lg font-bold tracking-[-0.01em] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#B8860B]" strokeWidth={1.5} />
            <span>{isKk ? 'Академия сабақтары' : 'Уроки Академии права'}</span>
          </h2>
          {ACADEMY_LESSONS.map((lesson) => {
            const completed = passport?.completedLessons.includes(lesson.id);
            const active = lesson.id === activeLesson.id;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => {
                  setActiveLessonId(lesson.id);
                  setSelectedChoice(null);
                  setQuizResult(null);
                }}
                className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer space-y-1 ${
                  active
                    ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] border-[#14213D] dark:border-[#F5B301]'
                    : 'bg-white dark:bg-[#161F30] border-[#14213D]/10 dark:border-white/10 hover:border-[#B8860B]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums opacity-80">
                  <span>{lesson.durationMin} мин · +{lesson.xpReward} XP</span>
                  {completed && <CheckCircle2 className="w-4 h-4 text-emerald-400" strokeWidth={1.5} />}
                </div>
                <div className="font-bold text-sm">{isKk ? lesson.titleKk : lesson.titleRu}</div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(20,33,61,0.06)] dark:shadow-none p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-[#B8860B]">
              <Sparkles className="w-4 h-4" strokeWidth={1.5} />
              <span>+{activeLesson.xpReward} XP</span>
            </span>
            <h2 className="text-2xl font-bold tracking-[-0.01em]">{isKk ? activeLesson.titleKk : activeLesson.titleRu}</h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#14213D]/85 dark:text-[#F3F4F6]/85 bg-[#F7F8FA] dark:bg-[#0F1623] p-4 rounded-xl border border-[#14213D]/10 dark:border-white/10">
              {isKk ? activeLesson.contentKk : activeLesson.contentRu}
            </p>
          </div>

          <div className="pt-4 border-t border-[#14213D]/10 dark:border-white/10 space-y-3">
            <div className="text-xs font-bold uppercase text-[#1D4ED8] dark:text-[#93C5FD]">
              {isKk ? 'Білімді тексеру викторинасы' : 'Мини-тест для закрепления'}
            </div>
            <h3 className="text-base font-bold">
              {isKk ? activeLesson.quiz.questionKk : activeLesson.quiz.questionRu}
            </h3>
            <div className="space-y-2">
              {(isKk ? activeLesson.quiz.optionsKk : activeLesson.quiz.optionsRu).map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => void handleAnswerQuiz(idx)}
                  className={`w-full text-left px-4 py-3 min-h-[44px] rounded-xl border text-sm font-semibold cursor-pointer transition-colors ${
                    selectedChoice === idx
                      ? idx === activeLesson.quiz.correctIndex
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-600 text-emerald-900 dark:text-emerald-200'
                        : 'bg-[#FEF2F2] dark:bg-red-950/50 border-red-600 text-red-900 dark:text-red-200'
                      : 'bg-[#F7F8FA] dark:bg-[#0F1623] border-[#14213D]/12 dark:border-white/12 hover:border-[#B8860B]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            {quizResult === 'CORRECT' && (
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/40 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                {isKk ? activeLesson.quiz.explanationKk : activeLesson.quiz.explanationRu}
              </div>
            )}
            {quizResult === 'WRONG' && (
              <div className="p-3.5 rounded-xl bg-[#FFF7E6] dark:bg-amber-950/30 border border-[#F5D9A0] dark:border-amber-800/40 text-xs font-semibold text-amber-800 dark:text-amber-300">
                {isKk ? 'Тағы байқап көріңіз — сабақ мәтінін жоғарыдан қараңыз.' : 'Попробуйте другой вариант — подсказка есть в тексте урока выше.'}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
