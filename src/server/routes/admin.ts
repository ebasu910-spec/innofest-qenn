import crypto from 'node:crypto';
import {Router, type Request, type Response} from 'express';
import {db} from '../db.ts';
import {
  createRateLimiter,
  hashPassword,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from '../services/security.ts';
import {mapCompanyRow, mapLawyerRow, recalculateRatings} from '../services/queries.ts';
import {storageService} from '../services/storage.ts';
import {notificationService} from '../services/notifications.ts';
import {sanitizePlainText} from '../../shared/validation.ts';
import {requireAdmin, requireAuth, type AuthenticatedRequest} from '../middleware/auth.ts';
import type {
  AdminAnalyticsData,
  AdminVerificationApplication,
  ReviewData,
  VerificationDocData,
} from '../../shared/types.ts';

const router = Router();
const adminAuthLimiter = createRateLimiter({windowMs: 60_000, maxRequests: 15});

function getStoredAdminHash(): string | null {
  const row = db
    .prepare("SELECT value FROM system_settings WHERE key = 'admin_passcode_hash'")
    .get() as {value: string} | undefined;
  return row?.value || null;
}

function isEnvAdminPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length >= 6);
}

router.get('/status', (req: AuthenticatedRequest, res: Response): void => {
  const configured = isEnvAdminPasscodeConfigured() || Boolean(getStoredAdminHash());
  res.json({
    configured,
    isAdmin: req.authUser?.role === 'ADMIN',
  });
});

// First-run inline admin claim when neither ADMIN_PASSCODE env nor DB admin hash is set
router.post('/bootstrap', adminAuthLimiter, async (req: Request, res: Response): Promise<void> => {
  if (isEnvAdminPasscodeConfigured() || getStoredAdminHash()) {
    res.status(409).json({error: 'Пароль администратора уже настроен. Используйте вход.'});
    return;
  }

  const passcode = String(req.body?.passcode || '').trim();
  if (passcode.length < 8 || passcode.length > 128) {
    res.status(400).json({error: 'Задайте пароль модератора от 8 символов'});
    return;
  }

  const hash = await hashPassword(passcode);
  const result = db
    .prepare("INSERT OR IGNORE INTO system_settings (key, value) VALUES ('admin_passcode_hash', ?)")
    .run(hash);

  if (result.changes === 0) {
    res.status(409).json({error: 'Пароль администратора уже был установлен другим запросом.'});
    return;
  }

  const token = signSessionToken({userId: 'admin-root', role: 'ADMIN'}, 60 * 60 * 12);
  setSessionCookie(res, token);
  res.status(201).json({token});
});

router.post('/login', adminAuthLimiter, async (req: Request, res: Response): Promise<void> => {
  const passcode = String(req.body?.passcode || '');
  if (!passcode) {
    res.status(400).json({error: 'Введите пароль администратора'});
    return;
  }

  let authorized = false;
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass && envPass.length >= 6) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    authorized = a.length === b.length && crypto.timingSafeEqual(a, b);
  } else {
    const storedHash = getStoredAdminHash();
    if (!storedHash) {
      res.status(400).json({error: 'Администратор ещё не настроен. Задайте первичный пароль.'});
      return;
    }
    authorized = await verifyPassword(passcode, storedHash);
  }

  if (!authorized) {
    res.status(401).json({error: 'Неверный пароль администратора'});
    return;
  }

  const token = signSessionToken({userId: 'admin-root', role: 'ADMIN'}, 60 * 60 * 12);
  setSessionCookie(res, token);
  res.json({token});
});

router.get('/applications', requireAdmin, (_req: AuthenticatedRequest, res: Response): void => {
  const users = db
    .prepare(
      `SELECT id, role, first_name, last_name, middle_name, phone, email
       FROM users
       WHERE role IN ('LAWYER', 'COMPANY_ADMIN')
       ORDER BY created_at DESC`
    )
    .all() as Array<{
    id: string;
    role: 'LAWYER' | 'COMPANY_ADMIN';
    first_name: string;
    last_name: string;
    middle_name: string;
    phone: string;
    email: string;
  }>;

  const applications: AdminVerificationApplication[] = users.map((u) => {
    const lpRow = db.prepare('SELECT * FROM lawyer_profiles WHERE user_id = ?').get(u.id) as any;
    const compRow = db.prepare('SELECT * FROM companies WHERE admin_user_id = ?').get(u.id) as any;
    const docRows = db
      .prepare('SELECT * FROM verification_documents WHERE owner_user_id = ? ORDER BY created_at DESC')
      .all(u.id) as Array<{
      id: string;
      owner_user_id: string;
      type: string;
      original_name: string;
      mime_type: string;
      size_bytes: number;
      status: 'PENDING' | 'APPROVED' | 'REJECTED';
      created_at: string;
    }>;

    const documents: VerificationDocData[] = docRows.map((d) => ({
      id: d.id,
      ownerUserId: d.owner_user_id,
      type: d.type,
      originalName: d.original_name,
      mimeType: d.mime_type,
      sizeBytes: d.size_bytes,
      status: d.status,
      createdAt: d.created_at,
    }));

    return {
      userId: u.id,
      fullName: [u.last_name, u.first_name, u.middle_name].filter(Boolean).join(' '),
      email: u.email,
      phone: u.phone,
      role: u.role,
      lawyerProfile: lpRow ? mapLawyerRow(lpRow, {exposePhone: true}) : null,
      company: compRow ? mapCompanyRow(compRow, {exposePhone: true}) : null,
      documents,
    };
  });

  res.json({applications});
});

router.get('/documents/:docId', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const doc = db
    .prepare('SELECT id, owner_user_id, file_key, original_name, mime_type FROM verification_documents WHERE id = ?')
    .get(req.params.docId) as
    | {id: string; owner_user_id: string; file_key: string; original_name: string; mime_type: string}
    | undefined;

  if (!doc) {
    res.status(404).json({error: 'Документ не найден'});
    return;
  }

  if (req.authUser!.role !== 'ADMIN' && req.authUser!.id !== doc.owner_user_id) {
    res.status(403).json({error: 'Нет доступа к этому документу'});
    return;
  }

  try {
    const buffer = storageService.readDocument(doc.file_key);
    res.setHeader('Content-Type', doc.mime_type);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.original_name)}"`);
    res.send(buffer);
  } catch {
    res.status(404).json({error: 'Файл документа отсутствует на диске'});
  }
});

router.post('/applications/:userId/decision', requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const decision = req.body?.decision === 'APPROVED' ? 'APPROVED' : req.body?.decision === 'REJECTED' ? 'REJECTED' : null;
  if (!decision) {
    res.status(400).json({error: 'Укажите решение: APPROVED или REJECTED'});
    return;
  }

  const reason = sanitizePlainText(String(req.body?.reason || ''));
  if (decision === 'REJECTED' && reason.length < 4) {
    res.status(400).json({error: 'При отклонении необходимо указать причину'});
    return;
  }

  const user = db
    .prepare('SELECT id, phone, email, first_name, last_name FROM users WHERE id = ?')
    .get(req.params.userId) as
    | {id: string; phone: string; email: string; first_name: string; last_name: string}
    | undefined;

  if (!user) {
    res.status(404).json({error: 'Заявитель не найден'});
    return;
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE lawyer_profiles SET status = ?, rejection_reason = ? WHERE user_id = ?').run(
    decision,
    decision === 'REJECTED' ? reason : null,
    user.id
  );
  db.prepare('UPDATE companies SET status = ?, rejection_reason = ? WHERE admin_user_id = ?').run(
    decision,
    decision === 'REJECTED' ? reason : null,
    user.id
  );
  db.prepare(
    'UPDATE verification_documents SET status = ?, reviewed_by = ?, reviewed_at = ? WHERE owner_user_id = ?'
  ).run(decision, req.authUser!.id, now, user.id);

  if (decision === 'APPROVED') {
    await notificationService.sendSms(
      user.phone,
      'ҚАЛҚАН: ваш профиль юриста/компании верифицирован и опубликован в каталоге.',
      user.id
    );
    await notificationService.sendEmail(
      user.email,
      'Профиль верифицирован — ҚАЛҚАН',
      `Здравствуйте, ${user.first_name}! Ваша заявка одобрена. Теперь вы можете оформить подписку и публиковать услуги.`,
      user.id
    );
  } else {
    await notificationService.sendSms(
      user.phone,
      `ҚАЛҚАН: заявка на верификацию отклонена. Причина: ${reason}`,
      user.id
    );
    await notificationService.sendEmail(
      user.email,
      'Заявка на верификацию отклонена — ҚАЛҚАН',
      `Здравствуйте, ${user.first_name}. Ваша заявка отклонена по причине: ${reason}`,
      user.id
    );
  }

  res.json({ok: true, decision});
});

router.get('/analytics', requireAdmin, (_req: AuthenticatedRequest, res: Response): void => {
  const dailyRows = db
    .prepare(
      `SELECT substr(created_at, 1, 10) as d, COUNT(*) as queries, COUNT(DISTINCT COALESCE(user_id, id)) as users
       FROM bot_analytics_logs
       GROUP BY d
       ORDER BY d ASC
       LIMIT 14`
    )
    .all() as unknown as Array<{d: string; queries: number; users: number}>;

  const categoryRows = db
    .prepare(
      `SELECT category, COUNT(*) as cnt
       FROM bot_analytics_logs
       GROUP BY category
       ORDER BY cnt DESC
       LIMIT 8`
    )
    .all() as unknown as Array<{category: string; cnt: number}>;

  const langRows = db
    .prepare(
      `SELECT language, COUNT(*) as cnt
       FROM bot_analytics_logs
       GROUP BY language`
    )
    .all() as unknown as Array<{language: string; cnt: number}>;

  const totalQueriesRow = db.prepare('SELECT COUNT(*) as cnt FROM bot_analytics_logs').get() as {cnt: number};
  const totalDocsRow = db.prepare('SELECT COUNT(*) as cnt FROM generated_documents').get() as {cnt: number};

  const complaintRows = db
    .prepare(
      `SELECT id, vote, comment, question_text, created_at
       FROM bot_feedback
       WHERE vote = 'DOWN' OR length(trim(comment)) > 0
       ORDER BY created_at DESC
       LIMIT 25`
    )
    .all() as unknown as Array<{
    id: string;
    vote: string;
    comment: string;
    question_text: string;
    created_at: string;
  }>;

  const reviewRows = db
    .prepare(
      `SELECT id, author_id, author_name, lawyer_id, company_id, rating, text, case_category, COALESCE(moderation_status, 'APPROVED') as moderation_status, created_at
       FROM reviews
       ORDER BY created_at DESC
       LIMIT 30`
    )
    .all() as unknown as Array<{
    id: string;
    author_id: string;
    author_name: string;
    lawyer_id: string | null;
    company_id: string | null;
    rating: number;
    text: string;
    case_category: string;
    moderation_status: 'APPROVED' | 'HIDDEN';
    created_at: string;
  }>;

  const recentReviews: ReviewData[] = reviewRows.map((r) => ({
    id: r.id,
    authorId: r.author_id,
    authorName: r.author_name,
    lawyerId: r.lawyer_id,
    companyId: r.company_id,
    rating: r.rating,
    text: r.text,
    caseCategory: r.case_category,
    moderationStatus: r.moderation_status,
    createdAt: r.created_at,
  }));

  const totalQueries = totalQueriesRow.cnt;
  const totalDocuments = totalDocsRow.cnt;
  const conversionRatePercent = totalQueries > 0 ? Math.min(100, Math.round((totalDocuments / totalQueries) * 100)) : 0;

  const analytics: AdminAnalyticsData = {
    dailyUsers: dailyRows.map((r) => ({date: r.d, users: r.users, queries: r.queries})),
    topCategories: categoryRows.map((r) => ({category: r.category, count: r.cnt})),
    languageSplit: langRows.map((r) => ({
      language: r.language === 'kk' ? 'Қазақша (KK)' : 'Русский (RU)',
      count: r.cnt,
    })),
    conversionRatePercent,
    totalQueries,
    totalDocuments,
    feedbackComplaints: complaintRows.map((c) => ({
      id: c.id,
      vote: c.vote,
      comment: c.comment,
      questionText: c.question_text,
      createdAt: c.created_at,
    })),
    recentReviews,
  };

  res.json({analytics});
});

router.post('/reviews/:id/moderation', requireAdmin, (req: AuthenticatedRequest, res: Response): void => {
  const status = req.body?.status === 'HIDDEN' ? 'HIDDEN' : req.body?.status === 'APPROVED' ? 'APPROVED' : null;
  if (!status) {
    res.status(400).json({error: 'Укажите статус APPROVED или HIDDEN'});
    return;
  }

  const row = db
    .prepare('SELECT id, lawyer_id, company_id FROM reviews WHERE id = ?')
    .get(req.params.id) as {id: string; lawyer_id: string | null; company_id: string | null} | undefined;

  if (!row) {
    res.status(404).json({error: 'Отзыв не найден'});
    return;
  }

  db.prepare('UPDATE reviews SET moderation_status = ? WHERE id = ?').run(status, row.id);
  recalculateRatings({lawyerId: row.lawyer_id, companyId: row.company_id});

  res.json({ok: true, status});
});

export default router;
