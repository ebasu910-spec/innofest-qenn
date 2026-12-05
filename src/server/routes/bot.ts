import crypto from 'node:crypto';
import {Router, type Response} from 'express';
import {db} from '../db.ts';
import {generateLegalBotReply} from '../ai/geminiLegalBot.ts';
import {createRateLimiter} from '../services/security.ts';
import {rankLawyers} from '../services/recommendations.ts';
import {getApprovedLawyerCards} from '../services/queries.ts';
import {awardPassportProgress} from '../services/passport.ts';
import {sanitizePlainText} from '../../shared/validation.ts';
import {requireAuth, type AuthenticatedRequest} from '../middleware/auth.ts';
import type {
  BotStructuredResponse,
  ChatMessageData,
  ChatMode,
  ChatSessionData,
  ConversationalMessageMeta,
  Language,
  LawyerCardData,
} from '../../shared/types.ts';

const router = Router();
const chatLimiter = createRateLimiter({windowMs: 60_000, maxRequests: 20});

function getSessionMessages(sessionId: string): ChatMessageData[] {
  const rows = db
    .prepare('SELECT id, session_id, sender, text, structured_json, created_at FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC, rowid ASC')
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

function getRankedLawyersForRecommendation(
  category?: string,
  queryText?: string,
  exposePhone = false
): Array<LawyerCardData & {recommendationScore: number}> {
  const approved = getApprovedLawyerCards({exposePhone});
  const wonCasesRows = db
    .prepare(`SELECT lawyer_id, category, COUNT(*) as cnt FROM lawyer_cases WHERE result = 'WON' GROUP BY lawyer_id, category`)
    .all() as Array<{lawyer_id: string; category: string; cnt: number}>;

  const wonMap = new Map<string, Record<string, number>>();
  for (const r of wonCasesRows) {
    const existing = wonMap.get(r.lawyer_id) || {};
    existing[r.category] = r.cnt;
    wonMap.set(r.lawyer_id, existing);
  }

  const rankables = approved.map((l) => ({
    ...l,
    wonCasesByCategory: wonMap.get(l.id) || {},
    reviewTexts: l.reviews.map((rev) => ({text: rev.text, caseCategory: rev.caseCategory})),
  }));

  return rankLawyers(rankables, category, queryText).slice(0, 3);
}

router.get('/sessions', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const rows = db
    .prepare('SELECT id, user_id, mode, title, created_at, updated_at FROM chat_sessions WHERE user_id = ? ORDER BY updated_at DESC')
    .all(req.authUser!.id) as Array<{
    id: string;
    user_id: string;
    mode: ChatMode;
    title: string;
    created_at: string;
    updated_at: string;
  }>;

  const sessions: ChatSessionData[] = rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    mode: r.mode,
    title: r.title,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));

  res.json({sessions});
});

router.post('/sessions', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const mode = req.body?.mode as ChatMode;
  if (!['LEARN', 'DEFEND', 'LAWYER_SEARCH'].includes(mode)) {
    res.status(400).json({error: 'Неверный режим чата'});
    return;
  }
  if (mode === 'LAWYER_SEARCH') {
    const isLawyerRole = ['LAWYER', 'COMPANY_ADMIN', 'ADMIN'].includes(req.authUser!.role);
    if (!isLawyerRole || req.authUser!.isMinor) {
      res.status(403).json({error: 'Режим поиска норм доступен только зарегистрированным юристам'});
      return;
    }
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const title = sanitizePlainText(String(req.body?.title || 'Новый правовой запрос')).slice(0, 120) || 'Новый правовой запрос';

  db.prepare(
    'INSERT INTO chat_sessions (id, user_id, mode, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, req.authUser!.id, mode, title, now, now);

  res.status(201).json({
    session: {
      id,
      userId: req.authUser!.id,
      mode,
      title,
      createdAt: now,
      updatedAt: now,
      messages: [],
    },
  });
});

router.get('/sessions/:id', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const sessionRow = db
    .prepare('SELECT id, user_id, mode, title, created_at, updated_at FROM chat_sessions WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.authUser!.id) as
    | {id: string; user_id: string; mode: ChatMode; title: string; created_at: string; updated_at: string}
    | undefined;

  if (!sessionRow) {
    res.status(404).json({error: 'Чат не найден'});
    return;
  }

  res.json({
    session: {
      id: sessionRow.id,
      userId: sessionRow.user_id,
      mode: sessionRow.mode,
      title: sessionRow.title,
      createdAt: sessionRow.created_at,
      updatedAt: sessionRow.updated_at,
      messages: getSessionMessages(sessionRow.id),
    },
  });
});

router.patch('/sessions/:id', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const title = sanitizePlainText(String(req.body?.title || '')).slice(0, 120);
  if (title.length < 2) {
    res.status(400).json({error: 'Название должно содержать минимум 2 символа'});
    return;
  }
  const result = db
    .prepare('UPDATE chat_sessions SET title = ?, updated_at = ? WHERE id = ? AND user_id = ?')
    .run(title, new Date().toISOString(), req.params.id, req.authUser!.id);
  if (result.changes === 0) {
    res.status(404).json({error: 'Чат не найден'});
    return;
  }
  res.json({ok: true, title});
});

router.delete('/sessions/:id', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const result = db
    .prepare('DELETE FROM chat_sessions WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.authUser!.id);
  if (result.changes === 0) {
    res.status(404).json({error: 'Чат не найден'});
    return;
  }
  res.json({ok: true});
});

router.post('/chat', chatLimiter, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const rawMessage = sanitizePlainText(String(req.body?.message || ''));
  const mode = (req.body?.mode as ChatMode) || 'LEARN';
  const language = ((req.body?.language as Language) || req.authUser?.language || 'ru') === 'kk' ? 'kk' : 'ru';
  const simplify = Boolean(req.body?.simplify);
  const requestedSessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId : null;
  const guestHistory = Array.isArray(req.body?.history) ? (req.body.history as ChatMessageData[]) : [];

  if (rawMessage.length < 2 || rawMessage.length > 4000) {
    res.status(400).json({error: 'Введите вопрос от 2 до 4000 символов'});
    return;
  }

  if (!['LEARN', 'DEFEND', 'LAWYER_SEARCH'].includes(mode)) {
    res.status(400).json({error: 'Некорректный режим работы бота'});
    return;
  }

  const user = req.authUser ?? null;
  const isMinor = user ? user.isMinor : false;

  if (mode === 'LAWYER_SEARCH') {
    if (!user || !['LAWYER', 'COMPANY_ADMIN', 'ADMIN'].includes(user.role) || isMinor) {
      res.status(403).json({error: 'Режим поиска норм доступен только юристам'});
      return;
    }
  }

  // Prepare SSE stream so frontend gets real-time status & result without timeout
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const sendEvent = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    let sessionId = requestedSessionId;
    let history: ChatMessageData[] = guestHistory;

    if (user && user.id !== 'admin-root') {
      const now = new Date().toISOString();
      if (sessionId) {
        const owned = db
          .prepare('SELECT id FROM chat_sessions WHERE id = ? AND user_id = ?')
          .get(sessionId, user.id) as {id: string} | undefined;
        if (!owned) {
          sessionId = null;
        }
      }

      if (!sessionId) {
        sessionId = crypto.randomUUID();
        const autoTitle = rawMessage.slice(0, 64) + (rawMessage.length > 64 ? '…' : '');
        db.prepare(
          'INSERT INTO chat_sessions (id, user_id, mode, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(sessionId, user.id, mode, autoTitle, now, now);
      } else {
        history = getSessionMessages(sessionId);
      }

      db.prepare(
        'INSERT INTO chat_messages (id, session_id, sender, text, structured_json, created_at) VALUES (?, ?, ?, ?, NULL, ?)'
      ).run(crypto.randomUUID(), sessionId, 'USER', rawMessage, now);
    }

    sendEvent('status', {
      phase: 'analyzing',
      sessionId,
    });

    const structured = await generateLegalBotReply({
      mode,
      isMinor,
      language,
      simplify,
      history,
      userMessage: rawMessage,
    });

    const logNow = new Date().toISOString();
    db.prepare(
      `INSERT INTO bot_analytics_logs (id, user_id, mode, category, language, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      user?.id ?? null,
      mode,
      structured.recommendedCategory || (structured.offTopic ? 'Вне темы' : 'Общее право'),
      language,
      logNow
    );

    let savedDocumentId: string | null = null;
    let savedCaseId: string | null = null;

    if (user && user.id !== 'admin-root' && sessionId) {
      const botNow = new Date().toISOString();
      db.prepare(
        'INSERT INTO chat_messages (id, session_id, sender, text, structured_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(crypto.randomUUID(), sessionId, 'BOT', structured.clarification, JSON.stringify(structured), botNow);

      db.prepare('UPDATE chat_sessions SET updated_at = ? WHERE id = ?').run(botNow, sessionId);

      // Persist UserCase & GeneratedDocument when a draft was prepared in DEFEND / minor mode
      if (structured.documentDraft) {
        const draft = structured.documentDraft;
        const canSaveDraft = !isMinor || Boolean(draft.isParentAppeal);
        if (canSaveDraft) {
          const existingCase = db
            .prepare('SELECT id FROM user_cases WHERE user_id = ? AND session_id = ? LIMIT 1')
            .get(user.id, sessionId) as {id: string} | undefined;

          if (existingCase) {
            savedCaseId = existingCase.id;
          } else {
            savedCaseId = crypto.randomUUID();
            db.prepare(
              'INSERT INTO user_cases (id, user_id, session_id, title, category, status, summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            ).run(
              savedCaseId,
              user.id,
              sessionId,
              draft.title || rawMessage.slice(0, 80),
              structured.recommendedCategory || 'Общее право',
              'DRAFT_READY',
              structured.clarification.slice(0, 400),
              botNow
            );
            db.prepare(
              `INSERT INTO case_timeline_events (id, user_case_id, event_type, title, description, due_date, created_at)
               VALUES (?, ?, 'CREATED', ?, ?, NULL, ?)`
            ).run(
              crypto.randomUUID(),
              savedCaseId,
              language === 'kk' ? 'Іс және жоба жасалды' : 'Создано дело и проект документа',
              draft.title,
              botNow
            );
          }

          savedDocumentId = crypto.randomUUID();
          db.prepare(
            `INSERT INTO generated_documents (id, user_case_id, user_id, type, title, recipient, sender, facts, legal_basis, request, attachments, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            savedDocumentId,
            savedCaseId,
            user.id,
            draft.type,
            draft.title,
            draft.recipient,
            draft.sender,
            draft.facts,
            draft.legalBasis,
            draft.request,
            draft.attachments || '',
            botNow
          );

          awardPassportProgress({userId: user.id, action: 'CREATE_DOCUMENT', itemId: savedDocumentId});
        }
      }
    }

    // Recommend ranked lawyers strictly for 18+ users in DEFEND mode when bot asks about lawyer preference
    const recommendedLawyers =
      !isMinor && mode === 'DEFEND' && (structured.askLawyerType || structured.documentDraft)
        ? getRankedLawyersForRecommendation(structured.recommendedCategory, rawMessage, Boolean(user && !isMinor))
        : [];

    sendEvent('result', {
      sessionId,
      structured,
      savedCaseId,
      savedDocumentId,
      recommendedLawyers,
    });
    res.end();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Ошибка при обращении к правовому ИИ-боту';
    sendEvent('error', {error: msg});
    res.end();
  }
});

router.post('/feedback', (req: AuthenticatedRequest, res: Response): void => {
  const vote = req.body?.vote === 'UP' ? 'UP' : req.body?.vote === 'DOWN' ? 'DOWN' : null;
  if (!vote) {
    res.status(400).json({error: 'Укажите оценку UP или DOWN'});
    return;
  }
  const comment = sanitizePlainText(String(req.body?.comment || '')).slice(0, 500);
  const questionText = sanitizePlainText(String(req.body?.questionText || '')).slice(0, 400);
  const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId : null;
  const messageId = typeof req.body?.messageId === 'string' ? req.body.messageId : null;

  db.prepare(
    `INSERT INTO bot_feedback (id, user_id, session_id, message_id, vote, comment, question_text, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    req.authUser?.id ?? null,
    sessionId,
    messageId,
    vote,
    comment,
    questionText,
    new Date().toISOString()
  );

  res.status(201).json({ok: true});
});

export default router;
