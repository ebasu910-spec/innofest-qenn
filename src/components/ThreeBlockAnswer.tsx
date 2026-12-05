import {useState} from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  Scale,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {BotStructuredResponse, LawyerCardData, LegalDocumentDraft} from '../shared/types.ts';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiDownloadFile, apiFetch} from '../lib/api.ts';
import {cleanText, formatArticleChip} from '../lib/cleanText.ts';
import {LawyerIdCard} from './LawyerIdCard.tsx';
import type {AppRoute} from './Header.tsx';

interface ThreeBlockAnswerProps {
  structured: BotStructuredResponse;
  recommendedLawyers?: LawyerCardData[];
  savedDocumentId?: string | null;
  sessionId?: string | null;
  messageId?: string;
  questionText?: string;
  onNavigate?: (path: AppRoute) => void;
}

export function ThreeBlockAnswer({
  structured,
  recommendedLawyers = [],
  savedDocumentId = null,
  sessionId = null,
  messageId,
  questionText = '',
  onNavigate,
}: ThreeBlockAnswerProps) {
  const {language, t} = useI18n();
  const {user} = useAuth();
  const isKk = language === 'kk';
  const isMinor = Boolean(user?.isMinor);

  const [lawyerChoice, setLawyerChoice] = useState<'STATE' | 'PRIVATE' | null>(null);
  const [draft, setDraft] = useState<LegalDocumentDraft | null>(structured.documentDraft ?? null);
  const [savedNotice, setSavedNotice] = useState<boolean>(Boolean(savedDocumentId));
  const [exportError, setExportError] = useState<string | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [vote, setVote] = useState<'UP' | 'DOWN' | null>(null);
  const [complaintBoxOpen, setComplaintBoxOpen] = useState(false);
  const [complaintText, setComplaintText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  const handleSaveToCase = async () => {
    if (!draft || !user) return;
    setExportError(null);
    try {
      await apiFetch('/api/documents', {
        method: 'POST',
        body: {
          ...draft,
          category: structured.recommendedCategory || 'Правовой документ',
        },
      });
      setSavedNotice(true);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Ошибка сохранения');
    }
  };

  const handleExport = async (format: 'pdf' | 'docx') => {
    if (!draft) return;
    setExportError(null);
    try {
      await apiDownloadFile('/api/documents/export-preview', {format, language, draft}, `zakon-rk-document.${format}`);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : isKk
          ? 'Файлды қалыптастыру қатесі'
          : 'Ошибка формирования файла'
      );
    }
  };

  const copyAnswer = async () => {
    const lawsTxt = structured.laws.map((l) => `- ${l.act} (${l.article}): ${l.summary}`).join('\n');
    const fullText = `${structured.clarification}\n\n${lawsTxt}\n\n${structured.solution}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const toggleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(`${structured.clarification}. ${structured.solution}`);
    utter.lang = isKk ? 'kk-KZ' : 'ru-RU';
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const submitFeedback = async (nextVote: 'UP' | 'DOWN', comment = '') => {
    setVote(nextVote);
    try {
      await apiFetch('/api/bot/feedback', {
        method: 'POST',
        body: {
          vote: nextVote,
          comment,
          questionText,
          sessionId,
          messageId,
        },
      });
      setFeedbackSent(true);
      if (nextVote === 'UP') setComplaintBoxOpen(false);
    } catch {
      // ignore
    }
  };

  if (structured.offTopic) {
    return (
      <div className="bg-[#FFF7E6] dark:bg-amber-950/35 border border-[#F5D9A0] dark:border-amber-800/40 rounded-2xl p-5 space-y-2 text-[#14213D] dark:text-[#F3F4F6]">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ShieldAlert className="w-5 h-5 text-[#B8860B]" strokeWidth={1.5} />
          <span>{t.bot.offTopicTitle}</span>
        </div>
        <p className="text-base leading-[1.6] max-w-[65ch]">
          {cleanText(structured.offTopicMessage || structured.clarification)}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-[#14213D] dark:text-[#F3F4F6] w-full max-w-full break-words [overflow-wrap:anywhere] overflow-hidden">
      {/* Block 1 */}
      <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 shadow-[0_8px_30px_rgba(20,33,61,0.05)] w-full max-w-full break-words [overflow-wrap:anywhere]">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#93C5FD]">
          {t.bot.blockClarification}
        </h4>
        <p className="mt-2.5 text-base leading-[1.65] max-w-[65ch] whitespace-pre-line break-words [overflow-wrap:anywhere]">
          {cleanText(structured.clarification)}
        </p>
      </section>

      {/* Block 2 */}
      <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 space-y-3 shadow-[0_8px_30px_rgba(20,33,61,0.05)]">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#93C5FD]">
          {t.bot.blockLaws}
        </h4>
        {structured.laws.length === 0 ? (
          <p className="text-base opacity-75">
            {isKk ? '«Әділет» АҚЖ қараңыз (adilet.zan.kz)' : 'См. ИПС «Әділет» (adilet.zan.kz)'}
          </p>
        ) : (
          <>
            <ul className="space-y-2.5">
              {structured.laws.map((law, i) => (
                <li
                  key={i}
                  className="rounded-xl border border-[#14213D]/10 dark:border-white/10 bg-[#F7F8FA] dark:bg-[#0F1623] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold">
                      {cleanText(law.act)} — {cleanText(law.article)}
                    </span>
                    {law.verifiedAt && (
                      <span className="tabular-nums text-[11px] font-medium px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                        {isKk ? 'Тексерілді' : 'Проверено'}: {law.verifiedAt}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-base leading-[1.6] max-w-[65ch] opacity-85">
                    {cleanText(law.summary)}
                  </p>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-2 pt-1">
              {structured.laws.map((law, i) => {
                const chipLabel = formatArticleChip(law.act, law.article);
                return law.url ? (
                  <a
                    key={`chip-${i}`}
                    href={law.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/12 dark:border-white/12 hover:border-[#B8860B] text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] transition-colors"
                  >
                    <span>{chipLabel}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#B8860B]" strokeWidth={1.5} />
                  </a>
                ) : (
                  <button
                    key={`chip-${i}`}
                    type="button"
                    onClick={() => onNavigate?.('/constitution')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/12 dark:border-white/12 hover:border-[#B8860B] text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] cursor-pointer transition-colors"
                  >
                    <span>{chipLabel}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* RAG Knowledge Base Sources */}
        {structured.ragSources && structured.ragSources.length > 0 && (
          <div className="pt-3 border-t border-[#14213D]/10 dark:border-white/10">
            <div className="text-[11px] font-semibold uppercase text-[#B8860B] mb-2">
              {isKk ? 'Білім базасының дереккөздері:' : 'Источники базы знаний:'}
            </div>
            <div className="flex flex-wrap gap-2">
              {structured.ragSources.map((src) => (
                <a
                  key={src.id}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/12 dark:border-white/12 text-xs font-medium hover:border-[#B8860B]"
                >
                  <span>{cleanText(src.title)}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#B8860B]" strokeWidth={1.5} />
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Block 3 */}
      <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 space-y-3 shadow-[0_8px_30px_rgba(20,33,61,0.05)]">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#93C5FD]">
          {t.bot.blockSolution}
        </h4>
        <p className="text-base leading-[1.65] max-w-[65ch] whitespace-pre-line">
          {cleanText(structured.solution)}
        </p>

        {/* Interactive Checklist */}
        {structured.checklist && structured.checklist.length > 0 && (
          <div className="pt-3 border-t border-[#14213D]/10 dark:border-white/10 space-y-2">
            <div className="text-xs font-extrabold uppercase text-[#B8860B] inline-flex items-center gap-1.5">
              <CheckSquare className="w-3.5 h-3.5" />
              <span>{isKk ? 'Құжаттар мен мерзімдер чек-листі' : 'Чек-лист документов и сроков'}</span>
            </div>
            <ul className="space-y-1.5">
              {structured.checklist.map((item, idx) => {
                const checked = checkedSteps.includes(idx);
                return (
                  <li key={idx}>
                    <label className="flex items-start gap-2 text-sm sm:text-base leading-[1.55] max-w-[65ch] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCheckedSteps((prev) =>
                            prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                          )
                        }
                        className="mt-1.5 accent-[#B8860B]"
                      />
                      <span className={checked ? 'line-through opacity-60' : ''}>{cleanText(item)}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Risk Notes */}
        {structured.riskNotes && (
          <div className="p-4 rounded-xl bg-[#FFF7E6] dark:bg-amber-950/30 border border-[#F5D9A0] dark:border-amber-800/40 text-sm leading-[1.55] flex items-start gap-2.5 max-w-[65ch]">
            <AlertTriangle className="w-5 h-5 text-[#B8860B] shrink-0 mt-0.5" strokeWidth={1.5} />
            <div>
              <strong>{isKk ? 'Тәуекелдер мен мерзімдер:' : 'На что обратить внимание:'}</strong>{' '}
              {cleanText(structured.riskNotes)}
            </div>
          </div>
        )}

        {/* Quick Action Strip */}
        <div className="pt-3 border-t border-[#14213D]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => void copyAnswer()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 hover:bg-[#F7F8FA] dark:hover:bg-[#0F1623] cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" strokeWidth={1.5} /> : <Copy className="w-4 h-4" strokeWidth={1.5} />}
              <span>{copied ? (isKk ? 'Көшірілді' : 'Скопировано') : (isKk ? 'Көшіру' : 'Скопировать')}</span>
            </button>
            <button
              type="button"
              onClick={toggleSpeak}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 hover:bg-[#F7F8FA] dark:hover:bg-[#0F1623] cursor-pointer"
            >
              {speaking ? <VolumeX className="w-4 h-4 text-red-600" strokeWidth={1.5} /> : <Volume2 className="w-4 h-4" strokeWidth={1.5} />}
              <span>{speaking ? (isKk ? 'Тоқтату' : 'Стоп') : (isKk ? 'Тыңдау' : 'Озвучить')}</span>
            </button>
            {!isMinor && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('/profile/lawyers')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#1D4ED8]/25 text-[#1D4ED8] dark:text-[#93C5FD] cursor-pointer"
              >
                <Scale className="w-4 h-4" strokeWidth={1.5} />
                <span>{isKk ? 'Заңгер табу' : 'Найти юриста'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void submitFeedback('UP')}
              title={isKk ? 'Пайдалы жауап' : 'Полезный ответ'}
              className={`p-2 rounded-xl border cursor-pointer ${
                vote === 'UP' ? 'bg-emerald-600 text-white border-emerald-600' : 'border-[#14213D]/15 dark:border-white/15'
              }`}
            >
              <ThumbsUp className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => {
                setVote('DOWN');
                setComplaintBoxOpen(true);
              }}
              title={isKk ? 'Қате туралы хабарлау' : 'Сообщить об ошибке в ответе'}
              className={`p-2 rounded-xl border cursor-pointer ${
                vote === 'DOWN' ? 'bg-red-600 text-white border-red-600' : 'border-[#14213D]/15 dark:border-white/15'
              }`}
            >
              <ThumbsDown className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {complaintBoxOpen && (
          <div className="p-3.5 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-red-200 dark:border-red-900/40 space-y-2 text-xs">
            <p className="font-semibold">{isKk ? 'Қате немесе нақтылау туралы жазыңыз:' : 'Уточните, что не так в ответе ИИ:'}</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={complaintText}
                onChange={(e) => setComplaintText(e.target.value)}
                placeholder={isKk ? 'Мысалы: басқа бап қажет...' : 'Например: указана устаревшая статья...'}
                className="flex-1 px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30]"
              />
              <button
                type="button"
                onClick={() => {
                  void submitFeedback('DOWN', complaintText);
                  setComplaintBoxOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-red-600 text-white font-semibold cursor-pointer"
              >
                {isKk ? 'Жіберу' : 'Отправить'}
              </button>
            </div>
          </div>
        )}
        {feedbackSent && (
          <p className="text-xs font-semibold text-emerald-600">
            {isKk ? 'Пікіріңіз ескерілді!' : 'Спасибо! Отзыв сохранён для контроля качества.'}
          </p>
        )}
      </section>

      {/* Editable Document Draft */}
      {draft && (!isMinor || draft.isParentAppeal) && (
        <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 border-t-[3px] border-t-[#B8860B] rounded-2xl p-6 space-y-3 shadow-[0_8px_30px_rgba(20,33,61,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#B8860B]" strokeWidth={1.5} />
              <span>{t.bot.documentDraftTitle}: {draft.type}</span>
            </h4>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <BookmarkCheck className="w-4 h-4" strokeWidth={1.5} />
                <span>{t.bot.savedNotice}</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <label className="block">
              <span className="text-xs font-semibold opacity-70">{isKk ? 'Кімге' : 'Кому'}</span>
              <input
                type="text"
                value={draft.recipient}
                onChange={(e) => setDraft({...draft, recipient: e.target.value})}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold opacity-70">{isKk ? 'Кімнен' : 'От кого'}</span>
              <input
                type="text"
                value={draft.sender}
                onChange={(e) => setDraft({...draft, sender: e.target.value})}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="text-xs font-semibold opacity-70">{isKk ? 'Тақырыбы' : 'Заголовок'}</span>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({...draft, title: e.target.value})}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
            />
          </label>

          <label className="block text-sm">
            <span className="text-xs font-semibold opacity-70">{isKk ? 'Мән-жайлар' : 'Обстоятельства'}</span>
            <textarea
              rows={3}
              value={draft.facts}
              onChange={(e) => setDraft({...draft, facts: e.target.value})}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
            />
          </label>

          <label className="block text-sm">
            <span className="text-xs font-semibold opacity-70">{isKk ? 'Құқықтық негіздеме' : 'Правовое обоснование'}</span>
            <textarea
              rows={2}
              value={draft.legalBasis}
              onChange={(e) => setDraft({...draft, legalBasis: e.target.value})}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
            />
          </label>

          <label className="block text-sm">
            <span className="text-xs font-semibold opacity-70">{isKk ? 'Талап / Өтініш' : 'Требование / Прошу'}</span>
            <textarea
              rows={2}
              value={draft.request}
              onChange={(e) => setDraft({...draft, request: e.target.value})}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623]"
            />
          </label>

          {exportError && <p className="text-xs font-semibold text-red-600">{exportError}</p>}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {user && !savedNotice && (
              <button
                type="button"
                onClick={() => void handleSaveToCase()}
                className="px-4 py-2.5 rounded-xl bg-[#14213D] dark:bg-[#B8860B] text-white dark:text-[#0F1623] text-xs font-semibold cursor-pointer min-h-[44px]"
              >
                {t.bot.saveToCaseBtn}
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleExport('pdf')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer min-h-[44px]"
            >
              <FileDown className="w-4 h-4" strokeWidth={1.5} />
              <span>{t.bot.exportPdfBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleExport('docx')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-[#F7F8FA] dark:bg-[#0F1623] text-xs font-semibold cursor-pointer min-h-[44px]"
            >
              <FileDown className="w-4 h-4" strokeWidth={1.5} />
              <span>{t.bot.exportDocxBtn}</span>
            </button>
          </div>
        </section>
      )}

      {/* State vs Private Lawyer Selection (18+ only) */}
      {!isMinor && structured.askLawyerType && (
        <section className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl p-6 space-y-3 shadow-[0_8px_30px_rgba(20,33,61,0.05)]">
          <p className="text-sm font-semibold">{t.bot.lawyerChoiceQuestion}</p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setLawyerChoice('STATE')}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer min-h-[44px] ${
                lawyerChoice === 'STATE'
                  ? 'bg-[#14213D] dark:bg-[#B8860B] text-white dark:text-[#0F1623] border-transparent'
                  : 'bg-[#F7F8FA] dark:bg-[#0F1623] border-[#14213D]/15 dark:border-white/15'
              }`}
            >
              {t.bot.stateLawyerBtn}
            </button>
            <button
              type="button"
              onClick={() => setLawyerChoice('PRIVATE')}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer min-h-[44px] ${
                lawyerChoice === 'PRIVATE'
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'bg-[#F7F8FA] dark:bg-[#0F1623] text-[#1D4ED8] dark:text-[#93C5FD] border-[#1D4ED8]/30'
              }`}
            >
              {t.bot.privateLawyerBtn}
            </button>
          </div>

          {lawyerChoice === 'STATE' && (
            <div className="bg-[#F7F8FA] dark:bg-[#0F1623] border border-[#14213D]/10 dark:border-white/10 rounded-xl p-4 text-sm">
              {t.bot.stateLawyerInfo}
            </div>
          )}

          {lawyerChoice === 'PRIVATE' && (
            <div className="space-y-3 pt-1">
              <h5 className="text-xs font-semibold uppercase tracking-wider">{t.bot.recommendedTitle}</h5>
              {recommendedLawyers.length === 0 ? (
                <p className="text-sm opacity-70">
                  {isKk
                    ? 'Барлық заңгерлерді көру үшін «Вакансиялар» қойындысын ашыңыз.'
                    : 'Откройте вкладку «Вакансии» для просмотра всех юристов.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {recommendedLawyers.map((lawyer) => (
                    <LawyerIdCard key={lawyer.id} lawyer={lawyer} compact />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
