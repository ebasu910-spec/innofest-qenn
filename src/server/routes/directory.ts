import crypto from 'node:crypto';
import {Router, type Response} from 'express';
import {db} from '../db.ts';
import {
  getApprovedCompanyCards,
  getApprovedLawyerCards,
  recalculateRatings,
} from '../services/queries.ts';
import {rankLawyers} from '../services/recommendations.ts';
import {reviewCreateSchema, sanitizePlainText} from '../../shared/validation.ts';
import {
  forbidIfMinor,
  requireAdultUser,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';

const router = Router();

// Public home endpoint: highest rated verified law company (>= 2 approved lawyers & >= 10 reviews)
router.get('/companies/top', (req: AuthenticatedRequest, res: Response): void => {
  const exposePhone = Boolean(req.authUser && !req.authUser.isMinor);
  const companies = getApprovedCompanyCards({exposePhone});
  const eligible = companies
    .filter((c) => c.lawyersCount >= 2 && c.reviewsCount >= 10)
    .sort((a, b) => b.ratingAvg - a.ratingAvg || b.reviewsCount - a.reviewsCount);
  const top = eligible[0] || companies[0] || null;
  res.json({company: top});
});

// Directory of law companies (blocked for <18 users)
router.get('/companies', forbidIfMinor, (req: AuthenticatedRequest, res: Response): void => {
  const exposePhone = Boolean(req.authUser && !req.authUser.isMinor);
  const companies = getApprovedCompanyCards({exposePhone});
  res.json({companies});
});

// Directory of lawyers with search, rating filter, and recommendation sort (blocked for <18 users)
router.get('/lawyers', forbidIfMinor, (req: AuthenticatedRequest, res: Response): void => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const city = String(req.query.city || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim();
  const minRating = Number(req.query.minRating || 0);
  const sort = String(req.query.sort || 'rating');
  const exposePhone = Boolean(req.authUser && !req.authUser.isMinor);

  let list = getApprovedLawyerCards({exposePhone});

  if (minRating > 0 && Number.isFinite(minRating)) {
    list = list.filter((l) => l.ratingAvg >= minRating);
  }

  if (city) {
    list = list.filter(
      (l) => l.city.toLowerCase().includes(city) || (l.cityKk || '').toLowerCase().includes(city)
    );
  }

  if (category) {
    const catLow = category.toLowerCase();
    list = list.filter(
      (l) =>
        l.specialization.some((s) => s.toLowerCase().includes(catLow)) ||
        (l.specializationKk || []).some((s) => s.toLowerCase().includes(catLow)) ||
        l.vacancies.some(
          (v) => v.category.toLowerCase().includes(catLow) || (v.categoryKk || '').toLowerCase().includes(catLow)
        )
    );
  }

  if (q) {
    list = list.filter((l) => {
      const hay = [
        l.fullName,
        l.city,
        l.cityKk || '',
        l.bio,
        l.bioKk || '',
        l.companyName || '',
        l.companyNameKk || '',
        ...l.specialization,
        ...(l.specializationKk || []),
        ...l.vacancies.map((v) => `${v.title} ${v.titleKk || ''} ${v.category} ${v.categoryKk || ''}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  if (sort === 'recommended') {
    const wonCasesRows = db
      .prepare(`SELECT lawyer_id, category, COUNT(*) as cnt FROM lawyer_cases WHERE result = 'WON' GROUP BY lawyer_id, category`)
      .all() as Array<{lawyer_id: string; category: string; cnt: number}>;
    const wonMap = new Map<string, Record<string, number>>();
    for (const r of wonCasesRows) {
      const curr = wonMap.get(r.lawyer_id) || {};
      curr[r.category] = r.cnt;
      wonMap.set(r.lawyer_id, curr);
    }

    const rankables = list.map((l) => ({
      ...l,
      wonCasesByCategory: wonMap.get(l.id) || {},
      reviewTexts: l.reviews.map((rev) => ({text: rev.text, caseCategory: rev.caseCategory})),
    }));
    list = rankLawyers(rankables, category, q);
  } else if (sort === 'experience') {
    list = [...list].sort((a, b) => b.experienceYears - a.experienceYears || b.ratingAvg - a.ratingAvg);
  } else if (sort === 'reviews') {
    list = [...list].sort((a, b) => b.reviewsCount - a.reviewsCount || b.ratingAvg - a.ratingAvg);
  } else {
    list = [...list].sort((a, b) => b.ratingAvg - a.ratingAvg || b.reviewsCount - a.reviewsCount);
  }

  res.json({lawyers: list});
});

// Submit review (strictly 18+ authenticated users only)
router.post('/reviews', requireAdultUser, (req: AuthenticatedRequest, res: Response): void => {
  const parsed = reviewCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: parsed.error.issues[0]?.message || 'Неверные данные отзыва'});
    return;
  }

  const {lawyerId, companyId, rating, text, caseCategory} = parsed.data;
  if (!lawyerId && !companyId) {
    res.status(400).json({error: 'Укажите юриста или компанию для отзыва'});
    return;
  }

  if (lawyerId) {
    const lawyer = db
      .prepare('SELECT id, user_id, status FROM lawyer_profiles WHERE id = ?')
      .get(lawyerId) as {id: string; user_id: string; status: string} | undefined;
    if (!lawyer || lawyer.status !== 'APPROVED') {
      res.status(404).json({error: 'Верифицированный юрист не найден'});
      return;
    }
    if (lawyer.user_id === req.authUser!.id) {
      res.status(403).json({error: 'Нельзя оставить отзыв самому себе'});
      return;
    }
  }

  if (companyId) {
    const company = db
      .prepare('SELECT id, admin_user_id, status FROM companies WHERE id = ?')
      .get(companyId) as {id: string; admin_user_id: string; status: string} | undefined;
    if (!company || company.status !== 'APPROVED') {
      res.status(404).json({error: 'Верифицированная компания не найдена'});
      return;
    }
    if (company.admin_user_id === req.authUser!.id) {
      res.status(403).json({error: 'Нельзя оставить отзыв собственной компании'});
      return;
    }
  }

  const authorName = `${req.authUser!.firstName} ${req.authUser!.lastName}`.trim();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO reviews (id, author_id, author_name, lawyer_id, company_id, rating, text, case_category, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    req.authUser!.id,
    authorName,
    lawyerId ?? null,
    companyId ?? null,
    rating,
    sanitizePlainText(text),
    sanitizePlainText(caseCategory),
    now
  );

  recalculateRatings({lawyerId, companyId});

  res.status(201).json({
    review: {
      id,
      authorId: req.authUser!.id,
      authorName,
      lawyerId: lawyerId ?? null,
      companyId: companyId ?? null,
      rating,
      text: sanitizePlainText(text),
      caseCategory: sanitizePlainText(caseCategory),
      createdAt: now,
    },
  });
});

router.post('/reviews/:id/report', forbidIfMinor, (req: AuthenticatedRequest, res: Response): void => {
  const review = db.prepare('SELECT id FROM reviews WHERE id = ?').get(req.params.id) as {id: string} | undefined;
  if (!review) {
    res.status(404).json({error: 'Отзыв не найден'});
    return;
  }
  const reason = sanitizePlainText(String(req.body?.reason || 'Подозрение на недостоверный отзыв')).slice(0, 300);
  db.prepare(
    'INSERT INTO review_reports (id, review_id, reporter_user_id, reason, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(crypto.randomUUID(), review.id, req.authUser?.id ?? null, reason, new Date().toISOString());

  res.status(201).json({ok: true});
});

export default router;
