import {useState, type ReactNode} from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  RotateCcw,
  Scale,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {GroundingSource} from '../shared/types.ts';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiFetch} from '../lib/api.ts';
import type {AppRoute} from './Header.tsx';

interface ConversationalAnswerProps {
  text: string;
  groundingSources?: GroundingSource[];
  streaming?: boolean;
  canRetry?: boolean;
  onRetry?: () => void;
  sessionId?: string | null;
  messageId?: string;
  questionText?: string;
  onNavigate?: (path: AppRoute) => void;
}

export function sanitizeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getHostnameLabel(uri: string, title?: string): string {
  const cleanTitle = (title || '').trim();
  if (cleanTitle) return cleanTitle;
  try {
    return new URL(uri).hostname;
  } catch {
    return uri;
  }
}

function renderInlineFormatting(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Matches markdown links, bare http(s) URLs, bold segments, italic segments, or inline code
  const tokenPattern =
    /(\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>()]+|\*\*[^*\n]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenPattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (/^\*\*[^*\n]+\*\*$/.test(token)) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-[#14213D] dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (/^\*[^*\n]+\*$/.test(token)) {
      nodes.push(
        <em key={`${keyPrefix}-i-${idx}`} className="italic text-[#14213D]/80 dark:text-[#F3F4F6]/85">
          {token.slice(1, -1)}
        </em>
      );
    } else if (/^`[^`\n]+`$/.test(token)) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="px-1.5 py-0.5 rounded bg-[#14213D]/6 dark:bg-white/10 text-xs font-mono text-[#B8860B] dark:text-[#F5B301]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const mdLinkMatch = /^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(token);
      if (mdLinkMatch) {
        const safeHref = sanitizeExternalUrl(mdLinkMatch[2]);
        if (safeHref) {
          nodes.push(
            <a
              key={`${keyPrefix}-a-${idx}`}
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1D4ED8] dark:text-[#93C5FD] underline underline-offset-2 hover:text-[#B8860B] break-words [overflow-wrap:anywhere]"
            >
              <span>{mdLinkMatch[1]}</span>
              <ExternalLink className="w-3.5 h-3.5 inline ml-1 align-baseline shrink-0" strokeWidth={1.75} />
            </a>
          );
        } else {
          nodes.push(mdLinkMatch[1]);
        }
      } else {
        nodes.push(token);
      }
    } else if (/^https?:\/\//i.test(token)) {
      const stripped = token.replace(/[.,;:!?)]+$/, '');
      const trailing = token.slice(stripped.length);
      const safeHref = sanitizeExternalUrl(stripped);
      if (safeHref) {
        nodes.push(
          <a
            key={`${keyPrefix}-u-${idx}`}
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#1D4ED8] dark:text-[#93C5FD] underline underline-offset-2 hover:text-[#B8860B] break-all [overflow-wrap:anywhere]"
          >
            {stripped}
          </a>
        );
        if (trailing) nodes.push(trailing);
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
    idx += 1;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function FormattedLegalProse({content}: {content: string}) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block (``` ... ```)
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push(
        <pre
          key={`code-${i}`}
          className="p-3 my-2 rounded-xl bg-[#14213D]/5 dark:bg-white/10 font-mono text-xs overflow-x-auto max-w-full break-words whitespace-pre-wrap"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Horizontal rule (---, ***, ___)
    if (/^(?:---|---|\*\*\*|___)$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="my-3 border-[#14213D]/10 dark:border-white/10" />);
      i += 1;
      continue;
    }

    // Headings (#, ##, ###)
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push(
        <h4
          key={`h-${i}`}
          className="text-sm sm:text-base font-bold text-[#14213D] dark:text-[#F3F4F6] pt-1 break-words [overflow-wrap:anywhere]"
        >
          {renderInlineFormatting(headingMatch[2], `h-${i}`)}
        </h4>
      );
      i += 1;
      continue;
    }

    // Unordered list (-, *, •)
    if (/^(?:[-*•])\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^(?:[-*•])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^(?:[-*•])\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${startIdx}`} className="list-disc pl-5 space-y-1.5 text-sm sm:text-base leading-[1.65]">
          {items.map((item, j) => (
            <li key={`uli-${startIdx}-${j}`} className="break-words [overflow-wrap:anywhere]">
              {renderInlineFormatting(item, `uli-${startIdx}-${j}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1., 2., ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${startIdx}`} className="list-decimal pl-5 space-y-1.5 text-sm sm:text-base leading-[1.65]">
          {items.map((item, j) => (
            <li key={`oli-${startIdx}-${j}`} className="break-words [overflow-wrap:anywhere]">
              {renderInlineFormatting(item, `oli-${startIdx}-${j}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph block
    const paraLines: string[] = [];
    const startIdx = i;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !/^(?:[-*•])\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p key={`p-${startIdx}`} className="text-sm sm:text-base leading-[1.65] whitespace-pre-line break-words [overflow-wrap:anywhere]">
        {renderInlineFormatting(paraLines.join('\n'), `p-${startIdx}`)}
      </p>
    );
  }

  return <div className="space-y-2.5 text-[#14213D] dark:text-[#F3F4F6] w-full max-w-full break-words [overflow-wrap:anywhere]">{blocks}</div>;
}

export function ConversationalAnswer({
  text,
  groundingSources = [],
  streaming = false,
  canRetry = false,
  onRetry,
  sessionId = null,
  messageId,
  questionText = '',
  onNavigate,
}: ConversationalAnswerProps) {
  const {language, t} = useI18n();
  const {user} = useAuth();
  const isKk = language === 'kk';
  const isMinor = Boolean(user?.isMinor);

  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [vote, setVote] = useState<'UP' | 'DOWN' | null>(null);
  const [complaintBoxOpen, setComplaintBoxOpen] = useState(false);
  const [complaintText, setComplaintText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  const handleCopy = async () => {
    try {
      const sourcesSuffix =
        groundingSources.length > 0
          ? `\n\n${t.bot.sourcesTitle}:\n${groundingSources.map((s) => `- ${s.title}: ${s.uri}`).join('\n')}`
          : '';
      await navigator.clipboard.writeText(`${text}${sourcesSuffix}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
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
    const utter = new SpeechSynthesisUtterance(text);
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

  const validSources = groundingSources
    .map((src) => ({title: getHostnameLabel(src.uri, src.title), uri: sanitizeExternalUrl(src.uri)}))
    .filter((s): s is {title: string; uri: string} => Boolean(s.uri));

  return (
    <div className="bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 rounded-2xl rounded-tl-sm p-4 sm:p-5 shadow-[0_8px_30px_rgba(20,33,61,0.05)] dark:shadow-none space-y-3.5 w-full max-w-full sm:max-w-[68ch] break-words [overflow-wrap:anywhere] overflow-hidden">
      <FormattedLegalProse content={text} />

      {validSources.length > 0 && (
        <div className="pt-3 border-t border-[#14213D]/10 dark:border-white/10 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#B8860B] dark:text-[#F5B301]">
            {t.bot.sourcesTitle}
          </div>
          <div className="flex flex-wrap gap-2">
            {validSources.map((src, i) => {
              const isAdilet = src.uri.toLowerCase().includes('adilet.zan.kz');
              return (
                <a
                  key={`${src.uri}-${i}`}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                    isAdilet
                      ? 'bg-[#FFF7E6] dark:bg-[#B8860B]/15 border-[#B8860B]/40 text-[#14213D] dark:text-[#F5B301] hover:border-[#B8860B]'
                      : 'bg-[#F7F8FA] dark:bg-[#0F1623] border-[#14213D]/12 dark:border-white/12 text-[#1D4ED8] dark:text-[#93C5FD] hover:border-[#1D4ED8]/50'
                  }`}
                >
                  <span className="truncate max-w-[230px]">{src.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#B8860B] dark:text-[#F5B301]" strokeWidth={1.5} />
                </a>
              );
            })}
          </div>
        </div>
      )}

      {!streaming && (
        <>
          <div className="pt-2.5 border-t border-[#14213D]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-xl border border-[#14213D]/12 dark:border-white/12 hover:bg-[#F7F8FA] dark:hover:bg-[#0F1623] text-[#14213D]/80 dark:text-[#F3F4F6]/85 cursor-pointer transition-colors"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.75} />
                ) : (
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
                <span>{copied ? t.bot.copiedBtn : t.bot.copyBtn}</span>
              </button>

              <button
                type="button"
                onClick={toggleSpeak}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-xl border border-[#14213D]/12 dark:border-white/12 hover:bg-[#F7F8FA] dark:hover:bg-[#0F1623] text-[#14213D]/80 dark:text-[#F3F4F6]/85 cursor-pointer transition-colors"
              >
                {speaking ? (
                  <VolumeX className="w-3.5 h-3.5 text-red-600" strokeWidth={1.5} />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
                <span>{speaking ? (isKk ? 'Тоқтату' : 'Стоп') : (isKk ? 'Тыңдау' : 'Озвучить')}</span>
              </button>

              {canRetry && onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-xl border border-[#14213D]/12 dark:border-white/12 hover:bg-[#F7F8FA] dark:hover:bg-[#0F1623] text-[#14213D]/80 dark:text-[#F3F4F6]/85 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{t.bot.retryBtn}</span>
                </button>
              )}

              {!isMinor && onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('/profile/lawyers')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-xl border border-[#1D4ED8]/25 text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#1D4ED8]/5 cursor-pointer transition-colors"
                >
                  <Scale className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{isKk ? 'Заңгер табу' : 'Найти юриста'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void submitFeedback('UP')}
                title={isKk ? 'Пайдалы жауап' : 'Полезный ответ'}
                className={`p-1.5 min-h-[34px] min-w-[34px] rounded-xl border cursor-pointer flex items-center justify-center ${
                  vote === 'UP'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'border-[#14213D]/12 dark:border-white/12 text-[#14213D]/70 dark:text-[#F3F4F6]/70'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setVote('DOWN');
                  setComplaintBoxOpen(true);
                }}
                title={isKk ? 'Қате туралы хабарлау' : 'Сообщить о неточности'}
                className={`p-1.5 min-h-[34px] min-w-[34px] rounded-xl border cursor-pointer flex items-center justify-center ${
                  vote === 'DOWN'
                    ? 'bg-red-600 text-white border-red-600'
                    : 'border-[#14213D]/12 dark:border-white/12 text-[#14213D]/70 dark:text-[#F3F4F6]/70'
                }`}
              >
                <ThumbsDown className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {complaintBoxOpen && (
            <div className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0F1623] border border-red-200 dark:border-red-900/40 space-y-2 text-xs">
              <p className="font-semibold">
                {isKk ? 'Жауапта не дұрыс емес екенін жазыңыз:' : 'Уточните, что не так в ответе ИИ:'}
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={complaintText}
                  onChange={(e) => setComplaintText(e.target.value)}
                  placeholder={isKk ? 'Мысалы: ескірген бап...' : 'Например: указана устаревшая статья...'}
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
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {isKk ? 'Пікіріңіз ескерілді!' : 'Спасибо! Отзыв сохранён.'}
            </p>
          )}
        </>
      )}
    </div>
  );
}
