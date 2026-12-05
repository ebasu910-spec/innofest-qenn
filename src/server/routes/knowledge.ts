import crypto from 'node:crypto';
import {Router, type Request, type Response} from 'express';
import {db} from '../db.ts';
import {requireAuth, type AuthenticatedRequest} from '../middleware/auth.ts';
import {
  awardPassportProgress,
  generatePassportPdf,
  getOrCreateLegalPassport,
} from '../services/passport.ts';
import type {KnowledgeArticleData, PlatformStatsData} from '../../shared/types.ts';

const router = Router();

interface KnowledgeRow {
  id: string;
  act_code: string;
  act_name_ru: string;
  act_name_kk: string;
  section_num: string;
  section_title_ru: string;
  section_title_kk: string;
  article_num: string;
  title_ru: string;
  title_kk: string;
  text_ru: string;
  text_kk: string;
  simple_ru: string;
  simple_kk: string;
  adilet_url: string;
  updated_at: string;
}

function mapArticle(r: KnowledgeRow, bookmarkedIds: Set<string>): KnowledgeArticleData {
  return {
    id: r.id,
    actCode: r.act_code,
    actNameRu: r.act_name_ru,
    actNameKk: r.act_name_kk,
    sectionNum: r.section_num,
    sectionTitleRu: r.section_title_ru,
    sectionTitleKk: r.section_title_kk,
    articleNum: r.article_num,
    titleRu: r.title_ru,
    titleKk: r.title_kk,
    textRu: r.text_ru,
    textKk: r.text_kk,
    simpleRu: r.simple_ru,
    simpleKk: r.simple_kk,
    adiletUrl: r.adilet_url,
    updatedAt: r.updated_at,
    bookmarked: bookmarkedIds.has(r.id),
  };
}

// Public platform statistics pulled dynamically from SQLite
router.get('/stats/public', (_req: Request, res: Response): void => {
  const articlesRow = db.prepare('SELECT COUNT(*) as cnt FROM knowledge_articles').get() as {cnt: number};
  const queriesRow = db.prepare('SELECT COUNT(*) as cnt FROM bot_analytics_logs').get() as {cnt: number};
  const lawyersRow = db
    .prepare(`SELECT COUNT(*) as cnt FROM lawyer_profiles WHERE status = 'APPROVED'`)
    .get() as {cnt: number};
  const companiesRow = db
    .prepare(`SELECT COUNT(*) as cnt FROM companies WHERE status = 'APPROVED'`)
    .get() as {cnt: number};
  const reviewsRow = db
    .prepare(
      `SELECT COUNT(*) as cnt FROM reviews WHERE moderation_status IS NULL OR moderation_status = 'APPROVED'`
    )
    .get() as {cnt: number};

  const stats: PlatformStatsData = {
    knowledgeArticlesCount: articlesRow.cnt,
    consultationsCount: queriesRow.cnt,
    verifiedLawyersCount: lawyersRow.cnt,
    verifiedCompaniesCount: companiesRow.cnt,
    reviewsCount: reviewsRow.cnt,
    languagesCount: 2,
    isDemo: true,
  };

  res.json({stats});
});

// Constitution & RK Codes Explorer
router.get('/constitution', (req: AuthenticatedRequest, res: Response): void => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const act = String(req.query.act || '').trim();
  const section = String(req.query.section || '').trim();

  const rows = db
    .prepare('SELECT * FROM knowledge_articles ORDER BY act_code ASC, section_num ASC, CAST(article_num AS INTEGER) ASC')
    .all() as unknown as KnowledgeRow[];

  const bookmarkedIds = new Set<string>();
  if (req.authUser && req.authUser.id !== 'admin-root') {
    const bRows = db
      .prepare('SELECT article_id FROM user_bookmarks WHERE user_id = ?')
      .all(req.authUser.id) as unknown as Array<{article_id: string}>;
    for (const b of bRows) bookmarkedIds.add(b.article_id);
  }

  let articles = rows.map((r) => mapArticle(r, bookmarkedIds));

  // Deterministic article of the day from Constitutional articles
  const constArticles = articles.filter((a) => a.actCode === 'CONSTITUTION_RK');
  const dayIndex = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  const articleOfDay =
    constArticles.length > 0 ? constArticles[dayIndex % constArticles.length] : articles[0] || null;

  if (act) {
    articles = articles.filter((a) => a.actCode === act);
  }
  if (section) {
    articles = articles.filter((a) => a.sectionNum === section);
  }
  if (q) {
    articles = articles.filter((a) => {
      const hay = [
        a.actNameRu,
        a.actNameKk,
        a.articleNum,
        a.titleRu,
        a.titleKk,
        a.textRu,
        a.textKk,
        a.simpleRu,
        a.simpleKk,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  res.json({articles, articleOfDay});
});

router.post('/constitution/:id/bookmark', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const article = db
    .prepare('SELECT id FROM knowledge_articles WHERE id = ?')
    .get(req.params.id) as {id: string} | undefined;
  if (!article) {
    res.status(404).json({error: 'Статья не найдена'});
    return;
  }

  const existing = db
    .prepare('SELECT id FROM user_bookmarks WHERE user_id = ? AND article_id = ?')
    .get(req.authUser!.id, article.id) as {id: string} | undefined;

  if (existing) {
    db.prepare('DELETE FROM user_bookmarks WHERE id = ?').run(existing.id);
    res.json({bookmarked: false});
  } else {
    db.prepare('INSERT INTO user_bookmarks (id, user_id, article_id, created_at) VALUES (?, ?, ?, ?)').run(
      crypto.randomUUID(),
      req.authUser!.id,
      article.id,
      new Date().toISOString()
    );
    res.json({bookmarked: true});
  }
});

router.post('/constitution/:id/read', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const article = db
    .prepare('SELECT id FROM knowledge_articles WHERE id = ?')
    .get(req.params.id) as {id: string} | undefined;
  if (!article) {
    res.status(404).json({error: 'Статья не найдена'});
    return;
  }
  const passport = awardPassportProgress({
    userId: req.authUser!.id,
    action: 'READ_ARTICLE',
    itemId: article.id,
  });
  res.json({passport});
});

// Digital Legal Passport
router.get('/passport', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  if (req.authUser!.id === 'admin-root') {
    res.status(400).json({error: 'Правовой паспорт недоступен для корневого администратора'});
    return;
  }
  const passport = getOrCreateLegalPassport(req.authUser!.id);
  res.json({passport});
});

router.post('/passport/event', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const action = req.body?.action as 'READ_ARTICLE' | 'COMPLETE_LESSON' | 'PASS_QUIZ' | 'CREATE_DOCUMENT';
  if (!['READ_ARTICLE', 'COMPLETE_LESSON', 'PASS_QUIZ', 'CREATE_DOCUMENT'].includes(action)) {
    res.status(400).json({error: 'Некорректное действие прогресса'});
    return;
  }
  const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId : undefined;
  const passport = awardPassportProgress({
    userId: req.authUser!.id,
    action,
    itemId,
  });
  res.json({passport});
});

router.post('/passport/export', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const passport = getOrCreateLegalPassport(req.authUser!.id);
  if (!passport) {
    res.status(404).json({error: 'Паспорт пользователя не найден'});
    return;
  }
  const language =
    req.body?.language === 'kk' || (!req.body?.language && req.authUser?.language === 'kk') ? 'kk' : 'ru';
  const buffer = await generatePassportPdf(passport, language);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="legal-passport-rk.pdf"');
  res.send(buffer);
});

export default router;
