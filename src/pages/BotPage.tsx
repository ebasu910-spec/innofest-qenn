import {useEffect, useRef, useState} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {
  Bot,
  History,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Scale,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
} from 'lucide-react';
import {useI18n} from '../context/I18nContext.tsx';
import {useAuth} from '../context/AuthContext.tsx';
import {apiFetch, buildApiHeaders} from '../lib/api.ts';
import {
  isStructuredBotResponse,
  type ChatMessageData,
  type ChatMode,
  type ChatSessionData,
  type ConversationalMessageMeta,
  type GroundingSource,
  type LawyerCardData,
} from '../shared/types.ts';
import {ThemisScalesSvg} from '../components/ThemisScalesSvg.tsx';
import {ChatHistoryDrawer} from '../components/ChatHistoryDrawer.tsx';
import {ThreeBlockAnswer} from '../components/ThreeBlockAnswer.tsx';
import {ConversationalAnswer} from '../components/ConversationalAnswer.tsx';
import type {AppRoute} from '../components/Header.tsx';
import {buttonTapProps, messageAppearProps} from '../lib/motion.ts';

interface LocalMessage extends ChatMessageData {
  recommendedLawyers?: LawyerCardData[];
  savedDocumentId?: string | null;
  questionText?: string;
  groundingSources?: GroundingSource[];
}

interface StoredGuestSession extends ChatSessionData {
  messages: LocalMessage[];
}

interface BotPageProps {
  onNavigate?: (path: AppRoute) => void;
}

const GUEST_CHATS_STORAGE_KEY = 'kalkan_guest_chat_sessions_v1';

const PROMPT_CHIPS_RU = [
  'Привет! Расскажи, с чего начать изучение своих прав',
  'Мне не выплатили зарплату — какие мои шаги?',
  'Что делать при штрафе или споре с продавцом',
];

const PROMPT_CHIPS_KK = [
  'Сәлем! Құқықтарымды үйренуді неден бастаған дұрыс?',
  'Маған жалақы төлемеді — қандай қадамдар жасау керек?',
  'Айыппұл немесе сатушымен дау туындаса не істеу керек',
];

function readGuestSessions(): StoredGuestSession[] {
  try {
    const raw = localStorage.getItem(GUEST_CHATS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredGuestSession[]) : [];
  } catch {
    return [];
  }
}

function writeGuestSessions(list: StoredGuestSession[]): void {
  try {
    localStorage.setItem(GUEST_CHATS_STORAGE_KEY, JSON.stringify(list.slice(0, 25)));
  } catch {
    // ignore storage quota errors
  }
}

export function BotPage({onNavigate}: BotPageProps) {
  const {language, t} = useI18n();
  const {user} = useAuth();
  const isKk = language === 'kk';
  const prefersReducedMotion = useReducedMotion();

  const isMinor = Boolean(user?.isMinor);
  const isLawyer = Boolean(user && !isMinor && ['LAWYER', 'COMPANY_ADMIN', 'ADMIN'].includes(user.role));
  const isAuthenticatedUser = Boolean(user && user.id !== 'admin-root');

  const [mode, setMode] = useState<ChatMode>('LEARN');
  const [simplify, setSimplify] = useState(false);
  const [sessions, setSessions] = useState<ChatSessionData[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [listening, setListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const messagesBoxRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const userScrolledUpRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('zakon_bot_prefill');
      if (raw) {
        const parsed = JSON.parse(raw) as {prompt?: string; mode?: ChatMode};
        if (parsed.prompt) setInput(parsed.prompt);
        if (parsed.mode && ['LEARN', 'DEFEND', 'LAWYER_SEARCH'].includes(parsed.mode)) {
          setMode(parsed.mode === 'LAWYER_SEARCH' && !isLawyer ? 'LEARN' : parsed.mode);
        }
        localStorage.removeItem('zakon_bot_prefill');
      }
    } catch {
      // ignore
    }
  }, [isLawyer]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const loadSessions = async () => {
    if (!isAuthenticatedUser) {
      const guest = readGuestSessions();
      setSessions(guest);
      return;
    }
    try {
      const data = await apiFetch<{sessions: ChatSessionData[]}>('/api/bot/sessions');
      setSessions(data.sessions);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadSessions();
  }, [isAuthenticatedUser, user?.id]);

  useEffect(() => {
    if (!userScrolledUpRef.current) {
      bottomRef.current?.scrollIntoView({behavior: 'smooth'});
    }
  }, [messages.length, sending, streamingText]);

  const handleViewportScroll = () => {
    const el = messagesBoxRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    userScrolledUpRef.current = distanceFromBottom > 120;
  };

  const persistGuestTurn = (
    targetSessionId: string | null,
    chatMode: ChatMode,
    firstPrompt: string,
    nextMessages: LocalMessage[]
  ): string => {
    const list = readGuestSessions();
    const now = new Date().toISOString();
    const sid = targetSessionId || `guest-${Date.now()}`;
    const existingIdx = list.findIndex((s) => s.id === sid);
    const title = firstPrompt.slice(0, 64) + (firstPrompt.length > 64 ? '…' : '');

    if (existingIdx >= 0) {
      list[existingIdx] = {
        ...list[existingIdx],
        mode: chatMode,
        updatedAt: now,
        messages: nextMessages,
      };
    } else {
      list.unshift({
        id: sid,
        userId: 'guest',
        mode: chatMode,
        title,
        createdAt: now,
        updatedAt: now,
        messages: nextMessages,
      });
    }
    writeGuestSessions(list);
    setSessions(list);
    return sid;
  };

  const handleSelectSession = async (id: string) => {
    setErrorMsg(null);
    setLastFailedPrompt(null);
    userScrolledUpRef.current = false;

    if (!isAuthenticatedUser) {
      const guest = readGuestSessions().find((s) => s.id === id);
      if (guest) {
        setActiveSessionId(guest.id);
        setMode(guest.mode);
        setMessages(guest.messages || []);
      }
      return;
    }

    try {
      const data = await apiFetch<{session: ChatSessionData}>(`/api/bot/sessions/${id}`);
      setActiveSessionId(data.session.id);
      setMode(data.session.mode);
      setMessages(
        (data.session.messages || []).map((msg) => {
          const meta = msg.structured && !isStructuredBotResponse(msg.structured)
            ? (msg.structured as ConversationalMessageMeta)
            : null;
          return {
            ...msg,
            groundingSources: meta?.groundingSources || [],
          };
        })
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.bot.assistantUnavailable);
    }
  };

  const handleNewChat = () => {
    abortControllerRef.current?.abort();
    setActiveSessionId(null);
    setMessages([]);
    setStreamingText('');
    setSending(false);
    setErrorMsg(null);
    setLastFailedPrompt(null);
    userScrolledUpRef.current = false;
  };

  const handleRenameSession = async (id: string, title: string) => {
    if (!isAuthenticatedUser) {
      const list = readGuestSessions().map((s) =>
        s.id === id ? {...s, title, updatedAt: new Date().toISOString()} : s
      );
      writeGuestSessions(list);
      setSessions(list);
      return;
    }
    await apiFetch(`/api/bot/sessions/${id}`, {
      method: 'PATCH',
      body: {title},
    });
    await loadSessions();
  };

  const handleDeleteSession = async (id: string) => {
    if (!isAuthenticatedUser) {
      const list = readGuestSessions().filter((s) => s.id !== id);
      writeGuestSessions(list);
      setSessions(list);
      if (activeSessionId === id) {
        handleNewChat();
      }
      return;
    }
    await apiFetch(`/api/bot/sessions/${id}`, {method: 'DELETE'});
    if (activeSessionId === id) {
      handleNewChat();
    }
    await loadSessions();
  };

  const startVoiceInput = () => {
    const SpeechRec =
      (window as unknown as {SpeechRecognition?: any; webkitSpeechRecognition?: any}).SpeechRecognition ||
      (window as unknown as {webkitSpeechRecognition?: any}).webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg(isKk ? 'Браузер дауыспен енгізуді қолдамайды' : 'Голосовой ввод не поддерживается вашим браузером');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = isKk ? 'kk-KZ' : 'ru-RU';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.start();
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    if (streamingText.trim()) {
      const partialMsg: LocalMessage = {
        id: `local-b-${Date.now()}`,
        sessionId: activeSessionId || 'temp',
        sender: 'BOT',
        text: streamingText.trim(),
        structured: null,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => {
        const next = [...prev, partialMsg];
        if (!isAuthenticatedUser) {
          const firstUserText = next.find((m) => m.sender === 'USER')?.text || partialMsg.text;
          const sid = persistGuestTurn(activeSessionId, mode, firstUserText, next);
          setActiveSessionId(sid);
        }
        return next;
      });
    }
    setStreamingText('');
    setSending(false);
  };

  const submitPrompt = async (
    promptText: string,
    appendOptimisticUser: boolean,
    customHistory?: LocalMessage[]
  ) => {
    const text = promptText.trim();
    if (!text || sending) return;

    userScrolledUpRef.current = false;
    setErrorMsg(null);
    setLastFailedPrompt(null);
    setStreamingText('');
    setSending(true);

    const baseMessages = customHistory ?? messages;
    const isRetryRequest =
      !appendOptimisticUser &&
      baseMessages.length > 0 &&
      baseMessages[baseMessages.length - 1]?.sender === 'USER' &&
      baseMessages[baseMessages.length - 1].text.trim() === text;
    const historySnapshot = (isRetryRequest ? baseMessages.slice(0, -1) : baseMessages).slice(-14);
    let workingMessages = baseMessages;

    if (appendOptimisticUser) {
      setInput('');
      const optimisticUserMsg: LocalMessage = {
        id: `local-u-${Date.now()}`,
        sessionId: activeSessionId || 'temp',
        sender: 'USER',
        text,
        structured: null,
        createdAt: new Date().toISOString(),
      };
      workingMessages = [...baseMessages, optimisticUserMsg];
      setMessages(workingMessages);
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        credentials: 'include',
        headers: buildApiHeaders(),
        signal: controller.signal,
        body: JSON.stringify({
          sessionId: isAuthenticatedUser ? activeSessionId : null,
          mode,
          language,
          simplify,
          isRetry: !appendOptimisticUser,
          message: text,
          history: historySnapshot.map((m) => ({
            sender: m.sender,
            text: m.text,
            structured: m.structured,
          })),
        }),
      });

      if (!res.ok) {
        let errTxt = t.bot.assistantUnavailable;
        try {
          const errJson = (await res.json()) as {error?: string};
          if (errJson.error) errTxt = errJson.error;
        } catch {
          // ignore
        }
        throw new Error(errTxt);
      }

      if (!res.body) {
        throw new Error(t.bot.assistantUnavailable);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let receivedResult = false;
      let accumulatedStream = '';

      const processSseChunk = (chunk: string) => {
        const trimmedChunk = chunk.trim();
        if (!trimmedChunk) return;
        const lines = trimmedChunk.split('\n');
        let eventName = 'message';
        const dataLines: string[] = [];

        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim());
          }
        }

        if (dataLines.length === 0) return;
        const dataStr = dataLines.join('\n');
        let payload: {
          sessionId?: string | null;
          messageId?: string;
          delta?: string;
          replyText?: string;
          groundingSources?: GroundingSource[];
          meta?: ConversationalMessageMeta;
          error?: string;
        };

        try {
          payload = JSON.parse(dataStr);
        } catch {
          return;
        }

        if (eventName === 'error') {
          throw new Error(payload.error || t.bot.assistantUnavailable);
        }

        if (eventName === 'chunk' && typeof payload.delta === 'string') {
          accumulatedStream += payload.delta;
          setStreamingText(accumulatedStream);
        }

        if (eventName === 'result') {
          receivedResult = true;
          const finalReply =
            typeof payload.replyText === 'string' && payload.replyText.trim()
              ? payload.replyText
              : accumulatedStream.trim() || (isKk ? 'Жауап алынбады.' : 'Ответ не получен.');
          const resolvedSessionId = payload.sessionId || activeSessionId || null;
          if (resolvedSessionId) {
            setActiveSessionId(resolvedSessionId);
          }
          const botMsg: LocalMessage = {
            id: payload.messageId || `local-b-${Date.now()}`,
            sessionId: resolvedSessionId || 'temp',
            sender: 'BOT',
            text: finalReply,
            structured: payload.meta || {
              kind: 'CONVERSATIONAL',
              mode,
              groundingSources: payload.groundingSources || [],
            },
            groundingSources: payload.groundingSources || [],
            createdAt: new Date().toISOString(),
            questionText: text,
          };

          setStreamingText('');
          const finalMessages = [...workingMessages, botMsg];
          setMessages(finalMessages);

          if (!isAuthenticatedUser) {
            const firstUserPrompt = finalMessages.find((m) => m.sender === 'USER')?.text || text;
            const guestSid = persistGuestTurn(activeSessionId, mode, firstUserPrompt, finalMessages);
            setActiveSessionId(guestSid);
          } else {
            void loadSessions();
          }
        }
      };

      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, {stream: true}).replace(/\r\n/g, '\n');
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() || '';

        for (const chunk of chunks) {
          processSseChunk(chunk);
        }
      }

      if (buffer.trim()) {
        const remainingChunks = buffer.split('\n\n');
        for (const chunk of remainingChunks) {
          processSseChunk(chunk);
        }
      }

      if (!receivedResult && !controller.signal.aborted) {
        if (accumulatedStream.trim()) {
          const botMsg: LocalMessage = {
            id: `local-b-${Date.now()}`,
            sessionId: activeSessionId || 'temp',
            sender: 'BOT',
            text: accumulatedStream.trim(),
            structured: {
              kind: 'CONVERSATIONAL',
              mode,
              groundingSources: [],
            },
            groundingSources: [],
            createdAt: new Date().toISOString(),
            questionText: text,
          };
          setStreamingText('');
          const finalMessages = [...workingMessages, botMsg];
          setMessages(finalMessages);
          if (!isAuthenticatedUser) {
            const firstUserPrompt = finalMessages.find((m) => m.sender === 'USER')?.text || text;
            const guestSid = persistGuestTurn(activeSessionId, mode, firstUserPrompt, finalMessages);
            setActiveSessionId(guestSid);
          }
        } else {
          throw new Error(t.bot.assistantUnavailable);
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setStreamingText('');
      setLastFailedPrompt(text);
      setErrorMsg(err instanceof Error ? err.message : t.bot.assistantUnavailable);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setSending(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitPrompt(input, true);
  };

  const handleRetry = async () => {
    if (!lastFailedPrompt || sending) return;
    await submitPrompt(lastFailedPrompt, false);
  };

  const handleRegenerateLast = async (botMsgIndex: number) => {
    if (sending) return;
    // Find the preceding user message
    let promptText = '';
    for (let i = botMsgIndex - 1; i >= 0; i -= 1) {
      if (messages[i].sender === 'USER') {
        promptText = messages[i].text;
        break;
      }
    }
    if (!promptText) return;
    const trimmedHistory = messages.slice(0, botMsgIndex);
    setMessages(trimmedHistory);
    await submitPrompt(promptText, false, trimmedHistory);
  };

  const chips = isKk ? PROMPT_CHIPS_KK : PROMPT_CHIPS_RU;

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-8 flex flex-col min-h-[calc(100vh-4.5rem)]">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3.5 border-b border-[#14213D]/10 dark:border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-xs sm:text-sm font-semibold cursor-pointer hover:border-[#B8860B]/60 transition-colors"
          >
            <History className="w-4 h-4 text-[#B8860B] dark:text-[#F5B301]" strokeWidth={1.5} />
            <span>{t.bot.historyBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-xs sm:text-sm font-semibold cursor-pointer hover:border-[#B8860B]/60 transition-colors"
          >
            <Plus className="w-4 h-4 text-[#B8860B] dark:text-[#F5B301]" strokeWidth={1.75} />
            <span>{t.bot.newChatBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setSimplify((p) => !p)}
            aria-pressed={simplify}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
              simplify
                ? 'bg-[#F5B301] text-[#14213D] border-[#F5B301] shadow-sm'
                : 'bg-white dark:bg-[#161F30] border-[#14213D]/15 dark:border-white/15 hover:border-[#B8860B]/60'
            }`}
          >
            <Sparkles className="w-4 h-4" strokeWidth={1.5} />
            <span>{isKk ? 'Қарапайым тілмен' : 'Объясни проще'}</span>
          </button>
        </div>

        <span className="text-xs font-semibold text-[#14213D]/70 dark:text-[#F3F4F6]/70 inline-flex items-center gap-1.5">
          <Scale className="w-3.5 h-3.5 text-[#B8860B] dark:text-[#F5B301]" strokeWidth={1.5} />
          <span>
            {mode === 'LEARN'
              ? t.bot.modeLearn
              : mode === 'DEFEND'
              ? t.bot.modeDefend
              : t.bot.modeLawyerSearch}
          </span>
        </span>
      </div>

      {isMinor && (
        <div className="mt-3 rounded-2xl border border-[#F5D9A0] dark:border-[#B8860B]/40 bg-[#FFF7E6] dark:bg-[#B8860B]/10 p-3.5 text-xs sm:text-sm flex items-start gap-2.5 text-[#14213D] dark:text-[#F3F4F6]">
          <ShieldAlert className="w-4 h-4 text-[#B8860B] dark:text-[#F5B301] shrink-0 mt-0.5" strokeWidth={1.5} />
          <span>{t.bot.minorBanner}</span>
        </div>
      )}

      {/* Scrollable Chat Viewport */}
      <div
        ref={messagesBoxRef}
        onScroll={handleViewportScroll}
        className="relative flex-1 min-h-[360px] overflow-y-auto my-4 p-4 sm:p-6 rounded-3xl border border-[#14213D]/10 dark:border-white/10 bg-white/70 dark:bg-[#111927]/75 shadow-[0_8px_30px_rgba(20,33,61,0.04)] flex flex-col justify-between"
      >
        {/* Subtle center scales watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.03] dark:opacity-[0.04]"
        >
          <Scale className="w-72 h-72 sm:w-96 sm:h-96 text-[#14213D] dark:text-[#F5B301]" strokeWidth={1.2} />
        </div>

        {messages.length === 0 && !sending ? (
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center py-6 sm:py-10 text-center space-y-4">
            <ThemisScalesSvg caption={t.bot.emblemCaption} />
            <div className="max-w-[56ch] space-y-1.5 px-2">
              <p className="text-base sm:text-lg font-semibold text-[#14213D] dark:text-[#F3F4F6]">
                {t.bot.welcomeTitle}
              </p>
              <p className="text-xs sm:text-sm text-[#14213D]/70 dark:text-[#F3F4F6]/70">
                {t.bot.welcomeSubtitle}
              </p>
            </div>
          </div>
        ) : (
          <div className="relative z-10 space-y-5 pb-2">
            {messages.map((m, idx) =>
              m.sender === 'USER' ? (
                <motion.div key={m.id} {...messageAppearProps} className="flex justify-end max-w-full">
                  <div className="max-w-[85%] sm:max-w-[72%] rounded-2xl rounded-br-sm bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] px-4 py-3 text-sm sm:text-base leading-[1.6] shadow-[0_6px_20px_rgba(20,33,61,0.08)] dark:shadow-none whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                    {m.text}
                  </div>
                </motion.div>
              ) : (
                <motion.div key={m.id} {...messageAppearProps} className="flex items-start gap-2.5 sm:gap-3 max-w-full">
                  <div
                    aria-hidden="true"
                    className="w-8 h-8 rounded-xl bg-[#14213D] dark:bg-[#1E2B45] text-[#F5B301] flex items-center justify-center shrink-0 mt-0.5 shadow-sm"
                  >
                    <Bot className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <div className="flex-1 min-w-0 max-w-full">
                    {isStructuredBotResponse(m.structured) ? (
                      <ThreeBlockAnswer
                        structured={m.structured}
                        recommendedLawyers={m.recommendedLawyers}
                        savedDocumentId={m.savedDocumentId}
                        sessionId={m.sessionId}
                        messageId={m.id}
                        questionText={m.questionText}
                        onNavigate={onNavigate}
                      />
                    ) : (
                      <ConversationalAnswer
                        text={m.text}
                        groundingSources={
                          m.groundingSources ||
                          (m.structured && !isStructuredBotResponse(m.structured)
                            ? m.structured.groundingSources
                            : [])
                        }
                        canRetry={idx === messages.length - 1 && !sending}
                        onRetry={() => void handleRegenerateLast(idx)}
                        sessionId={m.sessionId}
                        messageId={m.id}
                        questionText={m.questionText}
                        onNavigate={onNavigate}
                      />
                    )}
                  </div>
                </motion.div>
              )
            )}

            {sending && (
              <motion.div {...messageAppearProps} className="flex items-start gap-2.5 sm:gap-3 max-w-full">
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-xl bg-[#14213D] dark:bg-[#1E2B45] text-[#F5B301] flex items-center justify-center shrink-0 mt-0.5 shadow-sm"
                >
                  <Bot className="w-4 h-4" strokeWidth={1.75} />
                </div>

                <div className="flex-1 min-w-0 w-full max-w-full sm:max-w-[68ch] space-y-2.5">
                  <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 text-xs sm:text-sm font-semibold text-[#1D4ED8] dark:text-[#93C5FD]">
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      {[0, 1, 2].map((dot) => (
                        <motion.span
                          key={dot}
                          className="w-1.5 h-1.5 rounded-full bg-[#B8860B] dark:bg-[#F5B301]"
                          animate={
                            prefersReducedMotion
                              ? undefined
                              : {opacity: [0.35, 1, 0.35], y: [0, -3, 0]}
                          }
                          transition={
                            prefersReducedMotion
                              ? undefined
                              : {duration: 1.1, repeat: Infinity, delay: dot * 0.16, ease: 'easeInOut'}
                          }
                        />
                      ))}
                    </span>
                    <span>{t.bot.typingStatus}</span>
                  </div>

                  {streamingText && <ConversationalAnswer text={streamingText} streaming />}
                </div>
              </motion.div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Sticky Bottom Controls */}
      <div className="sticky bottom-16 md:bottom-0 space-y-2.5 pt-3 border-t border-[#14213D]/10 dark:border-white/10 bg-[#F7F8FA] dark:bg-[#0F1623]">
        {messages.length === 0 && !sending && (
          <div className="flex flex-wrap gap-2">
            {chips.map((chip, i) => (
              <motion.button
                key={i}
                {...buttonTapProps}
                type="button"
                onClick={() => setInput(chip)}
                className="px-3.5 py-2 min-h-[44px] rounded-xl bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 hover:border-[#B8860B]/60 text-xs sm:text-sm font-medium text-[#14213D] dark:text-[#F3F4F6] text-left cursor-pointer transition-colors"
              >
                {chip}
              </motion.button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('LEARN')}
            className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
              mode === 'LEARN'
                ? 'bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] border-transparent'
                : 'bg-white dark:bg-[#161F30] border-[#14213D]/15 dark:border-white/15 hover:border-[#14213D]/30'
            }`}
          >
            {t.bot.modeLearn}
          </button>

          <button
            type="button"
            onClick={() => setMode('DEFEND')}
            className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
              mode === 'DEFEND'
                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                : 'bg-white dark:bg-[#161F30] text-[#1D4ED8] dark:text-[#93C5FD] border-[#1D4ED8]/25 hover:border-[#1D4ED8]/50'
            }`}
          >
            {t.bot.modeDefend}
          </button>

          {isLawyer && (
            <button
              type="button"
              onClick={() => setMode('LAWYER_SEARCH')}
              className={`px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                mode === 'LAWYER_SEARCH'
                  ? 'bg-[#B8860B] text-white border-[#B8860B]'
                  : 'bg-white dark:bg-[#161F30] border-[#14213D]/15 dark:border-white/15 hover:border-[#B8860B]'
              }`}
            >
              {t.bot.modeLawyerSearch}
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-[#FEF2F2] dark:bg-red-950/35 px-4 py-3 text-xs sm:text-sm text-red-800 dark:text-red-200 flex flex-wrap items-center justify-between gap-3">
            <span className="font-medium">{errorMsg}</span>
            {lastFailedPrompt && (
              <button
                type="button"
                onClick={() => void handleRetry()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-white dark:bg-[#161F30] border border-red-300 dark:border-red-700/60 text-xs font-semibold text-red-800 dark:text-red-200 cursor-pointer hover:bg-red-50 dark:hover:bg-red-900/30"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{t.bot.retryBtn}</span>
              </button>
            )}
          </div>
        )}

        <form onSubmit={(e) => void handleSend(e)} className="flex items-end gap-2">
          <button
            type="button"
            onClick={startVoiceInput}
            title={isKk ? 'Дауыспен енгізу' : 'Голосовой ввод'}
            className={`p-3 rounded-xl border cursor-pointer min-h-[48px] shrink-0 transition-colors ${
              listening
                ? 'bg-red-600 text-white border-red-600 animate-pulse'
                : 'bg-white dark:bg-[#161F30] border-[#14213D]/15 dark:border-white/15 hover:border-[#14213D]/30'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" strokeWidth={1.5} /> : <Mic className="w-4 h-4" strokeWidth={1.5} />}
          </button>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend(e);
              }
            }}
            rows={2}
            placeholder={t.bot.inputPlaceholder}
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#14213D]/15 dark:border-white/15 bg-white dark:bg-[#161F30] text-sm sm:text-base focus:outline-none focus:border-[#1D4ED8] resize-none"
          />

          {sending ? (
            <button
              type="button"
              onClick={handleStop}
              className="px-4 py-3 rounded-xl bg-white dark:bg-[#161F30] border border-red-300 dark:border-red-700/60 text-red-700 dark:text-red-300 font-semibold text-sm inline-flex items-center gap-1.5 hover:bg-[#FEF2F2] dark:hover:bg-red-950/30 cursor-pointer min-h-[48px] shrink-0"
            >
              <Square className="w-4 h-4" strokeWidth={1.5} />
              <span>{t.bot.stopBtn}</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={input.trim().length < 2}
              className="px-4 py-3 rounded-xl bg-[#14213D] dark:bg-[#F5B301] text-white dark:text-[#14213D] font-semibold text-sm inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-45 cursor-pointer min-h-[48px] shrink-0"
            >
              <Send className="w-4 h-4 text-[#F5B301] dark:text-[#14213D]" strokeWidth={1.5} />
              <span className="hidden sm:inline">{t.bot.sendBtn}</span>
            </button>
          )}
        </form>

        <p className="text-xs text-[#14213D]/65 dark:text-[#F3F4F6]/65">{t.bot.disclaimer}</p>
      </div>

      <ChatHistoryDrawer
        open={drawerOpen}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onClose={() => setDrawerOpen(false)}
        onSelectSession={(id) => void handleSelectSession(id)}
        onNewChat={handleNewChat}
        onRenameSession={handleRenameSession}
        onDeleteSession={handleDeleteSession}
      />
    </div>
  );
}
