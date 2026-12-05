import crypto from 'node:crypto';
import {Router, type Response} from 'express';
import {z} from 'zod';
import type {
  BotStructuredResponse,
  ChatMessageData,
  ChatMode,
  ConversationalMessageMeta,
  Language,
} from '../../shared/types.ts';
import {isStructuredBotResponse} from '../../shared/types.ts';
import {isMinorBirthDate, sanitizePlainText} from '../../shared/validation.ts';
import {mapGeminiErrorToUserMessage, streamGeminiLegalChat} from '../ai/geminiChatService.ts';
import {db} from '../db.ts';
import {type AuthenticatedRequest} from '../middleware/auth.ts';
import {searchKnowledgeBaseRag} from '../services/rag.ts';
import {createRateLimiter} from '../services/security.ts';

const router = Router();
const assistantLimiter = createRateLimiter({windowMs: 60_000, maxRequests: 20});

const assistantBodySchema = z.object({
  message: z.string().min(2).max(4000),
  mode: z
    .enum(['learn', 'defend', 'lawyer-search', 'LEARN', 'DEFEND', 'LAWYER_SEARCH'])
    .optional()
    .default('learn'),
  language: z.enum(['ru', 'kk']).optional(),
  simplify: z.boolean().optional().default(false),
  isRetry: z.boolean().optional().default(false),
  sessionId: z.string().max(120).nullable().optional(),
  history: z
    .array(
      z.object({
        sender: z.enum(['USER', 'BOT']).optional(),
        role: z.enum(['user', 'assistant']).optional(),
        text: z.string().max(12000).optional(),
        content: z.string().max(12000).optional(),
        structured: z.unknown().optional(),
      })
    )
    .max(20)
    .optional()
    .default([]),
});

function toChatMode(rawMode: string): ChatMode {
  if (rawMode === 'defend' || rawMode === 'DEFEND') return 'DEFEND';
  if (rawMode === 'lawyer-search' || rawMode === 'LAWYER_SEARCH') return 'LAWYER_SEARCH';
  return 'LEARN';
}

export function getAssistantSessionMessages(sessionId: string): ChatMessageData[] {
  const rows = db
    .prepare(
      'SELECT id, session_id, sender, text, structured_json, created_at FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC, rowid ASC'
    )
    .all(sessionId) as Array<{
    id: string;
    session_id: string;
    sender: 'USER' | 'BOT';
    text: string;
    structured_json: string | null;
    created_at: string;
  }>;

  return rows.map((r) => {
    let structured: BotStructuredResponse | ConversationalMessageMeta | null = null;
    if (r.structured_json) {
      try {
        structured = JSON.parse(r.structured_json) as BotStructuredResponse | ConversationalMessageMeta;
      } catch {
        structured = null;
      }
    }
    return {
      id: r.id,
      sessionId: r.session_id,
      sender: r.sender,
      text: r.text,
      structured,
      createdAt: r.created_at,
    };
  });
}

export function prepareSessionTurn(params: {
  userId: string;
  requestedSessionId: string | null;
  rawMessage: string;
  chatMode: ChatMode;
  isRetry: boolean;
}): {sessionId: string; historyItems: ChatMessageData[]} {
  const now = new Date().toISOString();
  let sessionId = params.requestedSessionId;
  let historyItems: ChatMessageData[] = [];

  if (sessionId) {
    const owned = db
      .prepare('SELECT id FROM chat_sessions WHERE id = ? AND user_id = ?')
      .get(sessionId, params.userId) as {id: string} | undefined;
    if (!owned) {
      sessionId = null;
    }
  }

  if (!sessionId) {
    sessionId = crypto.randomUUID();
    const autoTitle = params.rawMessage.slice(0, 64) + (params.rawMessage.length > 64 ? '…' : '');
    db.prepare(
      'INSERT INTO chat_sessions (id, user_id, mode, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(sessionId, params.userId, params.chatMode, autoTitle, now, now);
    db.prepare(
      'INSERT INTO chat_messages (id, session_id, sender, text, structured_json, created_at) VALUES (?, ?, ?, ?, NULL, ?)'
    ).run(crypto.randomUUID(), sessionId, 'USER', params.rawMessage, now);
    return {sessionId, historyItems};
  }

  const existing = getAssistantSessionMessages(sessionId);
  const lastMsg = existing[existing.length - 1];
  const prevMsg = existing[existing.length - 2];

  if (params.isRetry && lastMsg?.sender === 'USER' && lastMsg.text === params.rawMessage) {
    // Retrying a failed turn: keep the existing USER message instead of duplicating it
    historyItems = existing.slice(0, -1);
  } else if (
    params.isRetry &&
    lastMsg?.sender === 'BOT' &&
    prevMsg?.sender === 'USER' &&
    prevMsg.text === params.rawMessage
  ) {
    // Regenerating the last BOT reply: remove superseded BOT message and keep preceding USER message
    db.prepare('DELETE FROM chat_messages WHERE id = ? AND session_id = ?').run(lastMsg.id, sessionId);
    historyItems = existing.slice(0, -2);
  } else {
    historyItems = existing;
    db.prepare(
      'INSERT INTO chat_messages (id, session_id, sender, text, structured_json, created_at) VALUES (?, ?, ?, ?, NULL, ?)'
    ).run(crypto.randomUUID(), sessionId, 'USER', params.rawMessage, now);
  }

  return {sessionId, historyItems};
}

router.post('/', assistantLimiter, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const parsedBody = assistantBodySchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({error: 'Введите вопрос от 2 до 4000 символов'});
    return;
  }

  const rawMessage = sanitizePlainText(parsedBody.data.message);
  if (rawMessage.length < 2 || rawMessage.length > 4000) {
    res.status(400).json({error: 'Введите вопрос от 2 до 4000 символов'});
    return;
  }

  const chatMode = toChatMode(parsedBody.data.mode);
  const language: Language =
    (parsedBody.data.language || req.authUser?.language || 'ru') === 'kk' ? 'kk' : 'ru';
  const simplify = Boolean(parsedBody.data.simplify);
  const requestedSessionId = parsedBody.data.sessionId || null;

  const user = req.authUser ?? null;

  let isMinor = Boolean(user?.isMinor);
  if (user && user.id !== 'admin-root') {
    const birthRow = db
      .prepare('SELECT birth_date FROM users WHERE id = ?')
      .get(user.id) as {birth_date: string} | undefined;
    if (birthRow?.birth_date) {
      isMinor = isMinorBirthDate(birthRow.birth_date);
    }
  }

  if (chatMode === 'LAWYER_SEARCH') {
    if (!user || !['LAWYER', 'COMPANY_ADMIN', 'ADMIN'].includes(user.role) || isMinor) {
      res.status(403).json({
        error:
          language === 'kk'
            ? 'Нормаларды іздеу режимі тек расталған заңгерлерге қолжетімді'
            : 'Режим поиска норм доступен только верифицированным юристам',
      });
      return;
    }
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  const sendEvent = (event: string, data: unknown) => {
    if (res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    let sessionId = requestedSessionId;
    let historyItems: ChatMessageData[] = [];

    if (user && user.id !== 'admin-root') {
      const prepared = prepareSessionTurn({
        userId: user.id,
        requestedSessionId: sessionId,
        rawMessage,
        chatMode,
        isRetry: Boolean(parsedBody.data.isRetry),
      });
      sessionId = prepared.sessionId;
      historyItems = prepared.historyItems;
    }

    const ragArticles = searchKnowledgeBaseRag(rawMessage, 3);

    const historyForGemini =
      historyItems.length > 0
        ? historyItems.slice(-14).map((m) => ({
            sender: m.sender,
            text:
              m.sender === 'BOT' && isStructuredBotResponse(m.structured)
                ? [m.structured.clarification, m.structured.solution].filter(Boolean).join('\n\n')
                : m.text,
          }))
        : parsedBody.data.history.slice(-14).map((m) => ({
            sender: (m.role === 'assistant' || m.sender === 'BOT' ? 'BOT' : 'USER') as 'USER' | 'BOT',
            text: sanitizePlainText(m.content || m.text || ''),
          }));

    sendEvent('status', {
      phase: 'analyzing',
      sessionId,
      provider: 'gemini',
    });

    const {text: replyText, groundingSources} = await streamGeminiLegalChat({
      mode: chatMode,
      language,
      isMinor,
      simplify,
      ragArticles,
      history: historyForGemini,
      userMessage: rawMessage,
      signal: abortController.signal,
      onChunk: (delta) => {
        sendEvent('chunk', {delta});
      },
    });

    if (abortController.signal.aborted) {
      return;
    }

    const meta: ConversationalMessageMeta = {
      kind: 'CONVERSATIONAL',
      mode: chatMode,
      groundingSources,
    };

    // Anonymized analytics log without plaintext user prompt
    const logNow = new Date().toISOString();
    try {
      db.prepare(
        `INSERT INTO bot_analytics_logs (id, user_id, mode, category, language, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(crypto.randomUUID(), user?.id ?? null, chatMode, 'ИИ-диалог', language, logNow);
    } catch (logErr) {
      console.warn('Failed to insert bot_analytics_log:', logErr);
    }

    let botMessageId = `msg-${crypto.randomUUID()}`;
    if (user && user.id !== 'admin-root' && sessionId) {
      try {
        botMessageId = crypto.randomUUID();
        const botNow = new Date().toISOString();
        db.prepare(
          'INSERT INTO chat_messages (id, session_id, sender, text, structured_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(botMessageId, sessionId, 'BOT', replyText, JSON.stringify(meta), botNow);

        db.prepare('UPDATE chat_sessions SET updated_at = ? WHERE id = ?').run(botNow, sessionId);
      } catch (dbErr) {
        console.warn('Failed to save chat message in db:', dbErr);
      }
    }

    sendEvent('result', {
      sessionId,
      messageId: botMessageId,
      replyText,
      groundingSources,
      meta,
      mode: chatMode,
    });
    res.end();
  } catch (err) {
    if (!res.writableEnded && !abortController.signal.aborted) {
      const errorMsg = mapGeminiErrorToUserMessage(err, language);
      sendEvent('error', {error: errorMsg});
      res.end();
    }
  }
});

export default router;
