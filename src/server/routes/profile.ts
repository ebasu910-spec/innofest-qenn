import crypto from 'node:crypto';
import {Router, type Response} from 'express';
import {db} from '../db.ts';
import {
  documentDraftSchema,
  lawyerCaseCreateSchema,
  sanitizePlainText,
  vacancyCreateSchema,
} from '../../shared/validation.ts';
import {
  calculateSubscriptionPrice,
  COMPANY_SEAT_TIERS,
  PRIVATE_LAWYER_PLANS,
  type CompanySeatsTier,
  type SubscriptionPeriod,
  type SubscriptionTarget,
} from '../../shared/pricing.config.ts';
import {paymentService} from '../services/payment.ts';
import {generateLegalDocx, generateLegalPdf} from '../services/documents.ts';
import {hasActiveSubscriptionForUser} from '../services/queries.ts';
import {awardPassportProgress} from '../services/passport.ts';
import {requireAuth, type AuthenticatedRequest} from '../middleware/auth.ts';
import type {
  CaseTimelineEvent,
  GeneratedDocumentData,
  LawyerCaseData,
  SubscriptionData,
  UserCaseData,
  VacancyData,
} from '../../shared/types.ts';

const router = Router();

function getUserDocumentsMap(userId: string): Map<string, GeneratedDocumentData[]> {
  const docRows = db
    .prepare('SELECT * FROM generated_documents WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as Array<{
    id: string;
    user_case_id: string;
    user_id: string;
    type: string;
    title: string;
    recipient: string;
    sender: string;
    facts: string;
    legal_basis: string;
    request: string;
    attachments: string;
    created_at: string;
  }>;

  const map = new Map<string, GeneratedDocumentData[]>();
  for (const d of docRows) {
    const item: GeneratedDocumentData = {
      id: d.id,
      userCaseId: d.user_case_id,
      userId: d.user_id,
      type: d.type,
      title: d.title,
      recipient: d.recipient,
      sender: d.sender,
      facts: d.facts,
      legalBasis: d.legal_basis,
      request: d.request,
      attachments: d.attachments,
      createdAt: d.created_at,
    };
    const arr = map.get(d.user_case_id) || [];
    arr.push(item);
    map.set(d.user_case_id, arr);
  }
  return map;
}

function getCaseEventsMap(caseIds: string[]): Map<string, CaseTimelineEvent[]> {
  const map = new Map<string, CaseTimelineEvent[]>();
  if (caseIds.length === 0) return map;
  const rows = db
    .prepare(
      `SELECT id, user_case_id, event_type, title, description, due_date, created_at
       FROM case_timeline_events
       WHERE user_case_id IN (${caseIds.map(() => '?').join(',')})
       ORDER BY created_at ASC`
    )
    .all(...caseIds) as unknown as Array<{
    id: string;
    user_case_id: string;
    event_type: string;
    title: string;
    description: string;
    due_date: string | null;
    created_at: string;
  }>;

  for (const r of rows) {
    const arr = map.get(r.user_case_id) || [];
    arr.push({
      id: r.id,
      userCaseId: r.user_case_id,
      eventType: r.event_type,
      title: r.title,
      description: r.description,
      dueDate: r.due_date,
      createdAt: r.created_at,
    });
    map.set(r.user_case_id, arr);
  }
  return map;
}

// Citizen "Моё дело"
router.get('/cases/my', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const caseRows = db
    .prepare('SELECT * FROM user_cases WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.authUser!.id) as unknown as Array<{
    id: string;
    user_id: string;
    session_id: string | null;
    title: string;
    category: string;
    status: string;
    summary: string;
    created_at: string;
  }>;

  const docsMap = getUserDocumentsMap(req.authUser!.id);
  const eventsMap = getCaseEventsMap(caseRows.map((c) => c.id));
  const cases: UserCaseData[] = caseRows.map((c) => ({
    id: c.id,
    userId: c.user_id,
    sessionId: c.session_id,
    title: c.title,
    category: c.category,
    status: c.status,
    summary: c.summary,
    createdAt: c.created_at,
    documents: docsMap.get(c.id) || [],
    events: eventsMap.get(c.id) || [],
  }));

  res.json({cases});
});

router.post('/cases/:id/events', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const owned = db
    .prepare('SELECT id FROM user_cases WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.authUser!.id) as {id: string} | undefined;
  if (!owned) {
    res.status(404).json({error: 'Дело не найдено'});
    return;
  }

  const title = sanitizePlainText(String(req.body?.title || '')).slice(0, 140);
  const description = sanitizePlainText(String(req.body?.description || '')).slice(0, 500);
  const eventType = sanitizePlainText(String(req.body?.eventType || 'NOTE')).slice(0, 40) || 'NOTE';
  const dueDate = req.body?.dueDate ? sanitizePlainText(String(req.body.dueDate)).slice(0, 32) : null;

  if (title.length < 2) {
    res.status(400).json({error: 'Укажите название шага дела'});
    return;
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO case_timeline_events (id, user_case_id, event_type, title, description, due_date, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, owned.id, eventType, title, description, dueDate, now);

  res.status(201).json({
    event: {
      id,
      userCaseId: owned.id,
      eventType,
      title,
      description,
      dueDate,
      createdAt: now,
    },
  });
});

router.patch('/cases/:id/status', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const status = String(req.body?.status || '').toUpperCase();
  if (!['OPEN', 'DRAFT_READY', 'SENT_TO_LAWYER', 'CLOSED'].includes(status)) {
    res.status(400).json({error: 'Некорректный статус дела'});
    return;
  }
  const owned = db
    .prepare('SELECT id FROM user_cases WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.authUser!.id) as {id: string} | undefined;
  if (!owned) {
    res.status(404).json({error: 'Дело не найдено'});
    return;
  }

  db.prepare('UPDATE user_cases SET status = ? WHERE id = ?').run(status, owned.id);
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO case_timeline_events (id, user_case_id, event_type, title, description, due_date, created_at)
     VALUES (?, ?, 'STATUS_CHANGE', ?, ?, NULL, ?)`
  ).run(crypto.randomUUID(), owned.id, `Статус изменён: ${status}`, 'Обновление статуса дела пользователем', now);

  res.json({ok: true, status});
});

router.get('/documents/my', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const rows = db
    .prepare('SELECT * FROM generated_documents WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.authUser!.id) as Array<{
    id: string;
    user_case_id: string;
    user_id: string;
    type: string;
    title: string;
    recipient: string;
    sender: string;
    facts: string;
    legal_basis: string;
    request: string;
    attachments: string;
    created_at: string;
  }>;

  res.json({
    documents: rows.map((d) => ({
      id: d.id,
      userCaseId: d.user_case_id,
      userId: d.user_id,
      type: d.type,
      title: d.title,
      recipient: d.recipient,
      sender: d.sender,
      facts: d.facts,
      legalBasis: d.legal_basis,
      request: d.request,
      attachments: d.attachments,
      createdAt: d.created_at,
    })),
  });
});

router.post('/documents', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const parsed = documentDraftSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: parsed.error.issues[0]?.message || 'Некорректные поля документа'});
    return;
  }

  const draft = parsed.data;
  if (req.authUser!.isMinor && !draft.isParentAppeal) {
    res.status(403).json({
      error: 'Создание процессуальных заявлений доступно с 18 лет. Вы можете сформировать обращение к родителям.',
    });
    return;
  }

  const now = new Date().toISOString();
  let userCaseId = typeof req.body?.userCaseId === 'string' ? req.body.userCaseId : '';
  if (userCaseId) {
    const ownedCase = db
      .prepare('SELECT id FROM user_cases WHERE id = ? AND user_id = ?')
      .get(userCaseId, req.authUser!.id) as {id: string} | undefined;
    if (!ownedCase) userCaseId = '';
  }
  if (!userCaseId) {
    userCaseId = crypto.randomUUID();
    db.prepare(
      'INSERT INTO user_cases (id, user_id, session_id, title, category, status, summary, created_at) VALUES (?, ?, NULL, ?, ?, ?, ?, ?)'
    ).run(
      userCaseId,
      req.authUser!.id,
      sanitizePlainText(draft.title),
      sanitizePlainText(req.body?.category || 'Правовой документ'),
      'DRAFT_READY',
      sanitizePlainText(draft.facts.slice(0, 300)),
      now
    );
  }

  const docId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO generated_documents (id, user_case_id, user_id, type, title, recipient, sender, facts, legal_basis, request, attachments, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    docId,
    userCaseId,
    req.authUser!.id,
    sanitizePlainText(draft.type),
    sanitizePlainText(draft.title),
    sanitizePlainText(draft.recipient),
    sanitizePlainText(draft.sender),
    sanitizePlainText(draft.facts),
    sanitizePlainText(draft.legalBasis),
    sanitizePlainText(draft.request),
    sanitizePlainText(draft.attachments || ''),
    now
  );

  db.prepare(
    `INSERT INTO case_timeline_events (id, user_case_id, event_type, title, description, due_date, created_at)
     VALUES (?, ?, 'DOCUMENT_CREATED', ?, ?, NULL, ?)`
  ).run(crypto.randomUUID(), userCaseId, sanitizePlainText(draft.title), 'Документ сохранён в Моё дело', now);

  awardPassportProgress({userId: req.authUser!.id, action: 'CREATE_DOCUMENT', itemId: docId});

  res.status(201).json({
    document: {
      id: docId,
      userCaseId,
      userId: req.authUser!.id,
      ...draft,
      createdAt: now,
    },
  });
});

router.put('/documents/:id', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const existing = db
    .prepare('SELECT * FROM generated_documents WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.authUser!.id) as {id: string; type: string} | undefined;
  if (!existing) {
    res.status(404).json({error: 'Документ не найден'});
    return;
  }

  const parsed = documentDraftSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: parsed.error.issues[0]?.message || 'Проверьте поля документа'});
    return;
  }
  const d = parsed.data;
  if (req.authUser!.isMinor && !d.isParentAppeal) {
    res.status(403).json({error: 'Редактирование официальных заявлений доступно с 18 лет'});
    return;
  }

  db.prepare(
    `UPDATE generated_documents
     SET type = ?, title = ?, recipient = ?, sender = ?, facts = ?, legal_basis = ?, request = ?, attachments = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    sanitizePlainText(d.type),
    sanitizePlainText(d.title),
    sanitizePlainText(d.recipient),
    sanitizePlainText(d.sender),
    sanitizePlainText(d.facts),
    sanitizePlainText(d.legalBasis),
    sanitizePlainText(d.request),
    sanitizePlainText(d.attachments || ''),
    req.params.id,
    req.authUser!.id
  );

  res.json({ok: true});
});

router.post('/documents/export-preview', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const format = req.body?.format === 'docx' ? 'docx' : 'pdf';
  const language = req.body?.language === 'kk' ? 'kk' : req.body?.language === 'ru' ? 'ru' : undefined;
  const parsed = documentDraftSchema.safeParse(req.body?.draft);
  if (!parsed.success) {
    res.status(400).json({error: parsed.error.issues[0]?.message || 'Некорректные данные документа'});
    return;
  }
  const draft = parsed.data;
  if (req.authUser?.isMinor && !draft.isParentAppeal) {
    res.status(403).json({error: 'Экспорт процессуальных заявлений недоступен для пользователей младше 18 лет'});
    return;
  }

  const buffer =
    format === 'docx' ? await generateLegalDocx(draft, language) : await generateLegalPdf(draft, language);
  const ext = format === 'docx' ? 'docx' : 'pdf';
  res.setHeader(
    'Content-Type',
    format === 'docx'
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : 'application/pdf'
  );
  res.setHeader('Content-Disposition', `attachment; filename="zakon-rk-document.${ext}"`);
  res.send(buffer);
});

router.post('/documents/:id/export', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const row = db
    .prepare('SELECT * FROM generated_documents WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.authUser!.id) as
    | {
        id: string;
        type: string;
        title: string;
        recipient: string;
        sender: string;
        facts: string;
        legal_basis: string;
        request: string;
        attachments: string;
      }
    | undefined;

  if (!row) {
    res.status(404).json({error: 'Документ не найден'});
    return;
  }

  const lowerType = row.type.toLowerCase();
  const lowerRecipient = row.recipient.toLowerCase();
  const isParentAppeal =
    lowerType.includes('родител') ||
    lowerRecipient.includes('родител') ||
    lowerType.includes('ата-ана') ||
    lowerRecipient.includes('ата-ана');
  if (req.authUser!.isMinor && !isParentAppeal) {
    res.status(403).json({error: 'Экспорт официальных заявлений недоступен пользователям младше 18 лет'});
    return;
  }

  const format = req.body?.format === 'docx' ? 'docx' : 'pdf';
  const language = req.body?.language === 'kk' ? 'kk' : req.body?.language === 'ru' ? 'ru' : undefined;
  const draft = {
    type: row.type,
    title: row.title,
    recipient: row.recipient,
    sender: row.sender,
    facts: row.facts,
    legalBasis: row.legal_basis,
    request: row.request,
    attachments: row.attachments,
    isParentAppeal,
  };

  const buffer =
    format === 'docx' ? await generateLegalDocx(draft, language) : await generateLegalPdf(draft, language);
  const ext = format === 'docx' ? 'docx' : 'pdf';
  res.setHeader(
    'Content-Type',
    format === 'docx'
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : 'application/pdf'
  );
  res.setHeader('Content-Disposition', `attachment; filename="document-${row.id.slice(0, 8)}.${ext}"`);
  res.send(buffer);
});

// Lawyer Private Cases ("Моё дело" юриста — strict owner only)
router.get('/lawyer/cases', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const lp = req.authUser!.lawyerProfile;
  if (!lp) {
    res.status(403).json({error: 'Доступно только для аккаунта юриста'});
    return;
  }
  const rows = db
    .prepare('SELECT * FROM lawyer_cases WHERE lawyer_id = ? ORDER BY date DESC, created_at DESC')
    .all(lp.id) as Array<{
    id: string;
    lawyer_id: string;
    title: string;
    summary: string;
    result: 'WON' | 'LOST' | 'SETTLED';
    date: string;
    category: string;
    created_at: string;
  }>;

  const cases: LawyerCaseData[] = rows.map((r) => ({
    id: r.id,
    lawyerId: r.lawyer_id,
    title: r.title,
    summary: r.summary,
    result: r.result,
    date: r.date,
    category: r.category,
    createdAt: r.created_at,
  }));

  res.json({cases});
});

router.post('/lawyer/cases', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const lp = req.authUser!.lawyerProfile;
  if (!lp) {
    res.status(403).json({error: 'Доступно только для аккаунта юриста'});
    return;
  }
  const parsed = lawyerCaseCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: parsed.error.issues[0]?.message || 'Неверные данные дела'});
    return;
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const d = parsed.data;
  db.prepare(
    'INSERT INTO lawyer_cases (id, lawyer_id, title, summary, result, date, category, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, lp.id, sanitizePlainText(d.title), sanitizePlainText(d.summary), d.result, d.date, sanitizePlainText(d.category), now);

  res.status(201).json({
    caseItem: {
      id,
      lawyerId: lp.id,
      title: sanitizePlainText(d.title),
      summary: sanitizePlainText(d.summary),
      result: d.result,
      date: d.date,
      category: sanitizePlainText(d.category),
      createdAt: now,
    },
  });
});

router.delete('/lawyer/cases/:id', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const lp = req.authUser!.lawyerProfile;
  if (!lp) {
    res.status(403).json({error: 'Доступно только для аккаунта юриста'});
    return;
  }
  const result = db
    .prepare('DELETE FROM lawyer_cases WHERE id = ? AND lawyer_id = ?')
    .run(req.params.id, lp.id);
  if (result.changes === 0) {
    res.status(404).json({error: 'Запись о деле не найдена'});
    return;
  }
  res.json({ok: true});
});

// Lawyer / Company Vacancies
router.get('/lawyer/vacancies', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const rows = db
    .prepare('SELECT * FROM vacancies WHERE owner_user_id = ? ORDER BY created_at DESC')
    .all(req.authUser!.id) as Array<{
    id: string;
    owner_user_id: string;
    lawyer_id: string | null;
    company_id: string | null;
    title: string;
    title_kk?: string;
    description: string;
    description_kk?: string;
    category: string;
    category_kk?: string;
    city: string;
    city_kk?: string;
    price_label: string;
    active: number;
    created_at: string;
  }>;

  const vacancies: VacancyData[] = rows.map((v) => ({
    id: v.id,
    ownerUserId: v.owner_user_id,
    lawyerId: v.lawyer_id,
    companyId: v.company_id,
    title: v.title,
    titleKk: v.title_kk || v.title,
    description: v.description,
    descriptionKk: v.description_kk || v.description,
    category: v.category,
    categoryKk: v.category_kk || v.category,
    city: v.city,
    cityKk: v.city_kk || v.city,
    priceLabel: v.price_label,
    active: v.active === 1,
    createdAt: v.created_at,
  }));

  res.json({vacancies});
});

router.post('/lawyer/vacancies', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const user = req.authUser!;
  if (!['LAWYER', 'COMPANY_ADMIN'].includes(user.role)) {
    res.status(403).json({error: 'Только верифицированные юристы и компании могут публиковать предложения'});
    return;
  }

  const isApproved =
    user.lawyerProfile?.status === 'APPROVED' || user.company?.status === 'APPROVED';
  if (!isApproved) {
    res.status(403).json({error: 'Ваш аккаунт ещё проходит модерацию администратора'});
    return;
  }

  const hasSub =
    user.lawyerProfile?.hasActiveSubscription ||
    user.company?.hasActiveSubscription ||
    hasActiveSubscriptionForUser(user.id);
  if (!hasSub) {
    res.status(402).json({error: 'Для публикации услуг и вакансий необходима активная подписка'});
    return;
  }

  const parsed = vacancyCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: parsed.error.issues[0]?.message || 'Неверные данные предложения'});
    return;
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const d = parsed.data;
  db.prepare(
    `INSERT INTO vacancies (id, owner_user_id, lawyer_id, company_id, title, description, category, city, price_label, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
  ).run(
    id,
    user.id,
    user.lawyerProfile?.id ?? null,
    user.company?.id ?? user.lawyerProfile?.companyId ?? null,
    sanitizePlainText(d.title),
    sanitizePlainText(d.description),
    sanitizePlainText(d.category),
    sanitizePlainText(d.city),
    sanitizePlainText(d.priceLabel),
    now
  );

  res.status(201).json({
    vacancy: {
      id,
      ownerUserId: user.id,
      lawyerId: user.lawyerProfile?.id ?? null,
      companyId: user.company?.id ?? user.lawyerProfile?.companyId ?? null,
      title: sanitizePlainText(d.title),
      description: sanitizePlainText(d.description),
      category: sanitizePlainText(d.category),
      city: sanitizePlainText(d.city),
      priceLabel: sanitizePlainText(d.priceLabel),
      active: true,
      createdAt: now,
    },
  });
});

router.delete('/lawyer/vacancies/:id', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const result = db
    .prepare('DELETE FROM vacancies WHERE id = ? AND owner_user_id = ?')
    .run(req.params.id, req.authUser!.id);
  if (result.changes === 0) {
    res.status(404).json({error: 'Предложение не найдено'});
    return;
  }
  res.json({ok: true});
});

// Subscriptions & Pricing
router.get('/lawyer/subscription', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const rows = db
    .prepare('SELECT * FROM subscriptions WHERE owner_user_id = ? ORDER BY created_at DESC')
    .all(req.authUser!.id) as Array<{
    id: string;
    owner_user_id: string;
    target_type: 'PRIVATE_LAWYER' | 'LAW_COMPANY';
    period: 'MONTHLY' | 'YEARLY';
    seats_tier: string;
    seats_limit: number;
    price_kzt: number;
    status: 'ACTIVE' | 'EXPIRED';
    starts_at: string;
    ends_at: string;
    auto_renew: number;
  }>;

  const subscriptions: SubscriptionData[] = rows.map((s) => ({
    id: s.id,
    ownerUserId: s.owner_user_id,
    targetType: s.target_type,
    period: s.period,
    seatsTier: s.seats_tier,
    seatsLimit: s.seats_limit,
    priceKzt: s.price_kzt,
    status: s.status,
    startsAt: s.starts_at,
    endsAt: s.ends_at,
    autoRenew: s.auto_renew === 1,
  }));

  res.json({
    subscriptions,
    pricing: {
      privateLawyer: PRIVATE_LAWYER_PLANS,
      companyTiers: COMPANY_SEAT_TIERS,
    },
  });
});

router.post('/lawyer/subscription', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const user = req.authUser!;
  if (!['LAWYER', 'COMPANY_ADMIN'].includes(user.role)) {
    res.status(403).json({error: 'Подписка доступна юристам и юридическим компаниям'});
    return;
  }

  const targetType: SubscriptionTarget =
    user.role === 'COMPANY_ADMIN' || req.body?.targetType === 'LAW_COMPANY'
      ? 'LAW_COMPANY'
      : 'PRIVATE_LAWYER';
  const period: SubscriptionPeriod = req.body?.period === 'YEARLY' ? 'YEARLY' : 'MONTHLY';
  const seatsTier = (req.body?.seatsTier as CompanySeatsTier | undefined) || 'UP_TO_5';

  if (targetType === 'LAW_COMPANY' && !COMPANY_SEAT_TIERS[seatsTier]) {
    res.status(400).json({error: 'Некорректный тариф компании'});
    return;
  }

  const payment = await paymentService.chargeSubscription({
    userId: user.id,
    targetType,
    period,
    seatsTier,
  });

  const {priceKzt, seatsLimit, seatsTier: resolvedTier} = calculateSubscriptionPrice({
    targetType,
    period,
    seatsTier,
  });

  const now = new Date();
  const ends = new Date(now.getTime() + (period === 'YEARLY' ? 365 : 30) * 24 * 60 * 60 * 1000);
  const subId = crypto.randomUUID();

  db.prepare("UPDATE subscriptions SET status = 'EXPIRED' WHERE owner_user_id = ? AND status = 'ACTIVE'").run(user.id);

  db.prepare(
    `INSERT INTO subscriptions (id, owner_user_id, target_type, period, seats_tier, seats_limit, price_kzt, status, starts_at, ends_at, auto_renew, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, 1, ?)`
  ).run(
    subId,
    user.id,
    targetType,
    period,
    resolvedTier,
    seatsLimit,
    priceKzt,
    now.toISOString(),
    ends.toISOString(),
    now.toISOString()
  );

  res.status(201).json({
    payment,
    subscription: {
      id: subId,
      ownerUserId: user.id,
      targetType,
      period,
      seatsTier: resolvedTier,
      seatsLimit,
      priceKzt,
      status: 'ACTIVE',
      startsAt: now.toISOString(),
      endsAt: ends.toISOString(),
      autoRenew: true,
    },
  });
});

// Update lawyer public bio/city/phone
router.put('/lawyer/profile', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const lp = req.authUser!.lawyerProfile;
  if (!lp) {
    res.status(403).json({error: 'Профиль юриста не найден'});
    return;
  }
  const currentYear = new Date().getFullYear();
  const maxExp = Math.max(0, currentYear - lp.birthYear - 22);
  const city = sanitizePlainText(String(req.body?.city || lp.city)).slice(0, 60);
  const bio = sanitizePlainText(String(req.body?.bio ?? lp.bio)).slice(0, 1200);
  const publicPhone = sanitizePlainText(String(req.body?.publicPhone || lp.publicPhone)).slice(0, 20);
  const experienceYears = Math.max(0, Math.min(maxExp, Number(req.body?.experienceYears ?? lp.experienceYears) || 0));
  const careerStartYear = currentYear - experienceYears;

  db.prepare(
    'UPDATE lawyer_profiles SET city = ?, bio = ?, public_phone = ?, experience_years = ?, career_start_year = ? WHERE id = ? AND user_id = ?'
  ).run(city, bio, publicPhone, experienceYears, careerStartYear, lp.id, req.authUser!.id);

  res.json({ok: true});
});

export default router;
