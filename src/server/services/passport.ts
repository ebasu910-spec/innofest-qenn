import fs from 'node:fs';
import PDFDocument from 'pdfkit';
import {db} from '../db.ts';
import type {LegalPassportData} from '../../shared/types.ts';

const REGULAR_FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const BOLD_FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';

export function resolvePassportLevel(xp: number): {
  level: number;
  levelCode: 'NOVICE' | 'SCHOLAR' | 'DEFENDER' | 'EXPERT';
  nextLevelXp: number;
} {
  if (xp >= 500) return {level: 4, levelCode: 'EXPERT', nextLevelXp: 1000};
  if (xp >= 250) return {level: 3, levelCode: 'DEFENDER', nextLevelXp: 500};
  if (xp >= 100) return {level: 2, levelCode: 'SCHOLAR', nextLevelXp: 250};
  return {level: 1, levelCode: 'NOVICE', nextLevelXp: 100};
}

export function getOrCreateLegalPassport(userId: string): LegalPassportData | null {
  const userRow = db
    .prepare('SELECT id, first_name, last_name, middle_name, birth_date FROM users WHERE id = ?')
    .get(userId) as
    | {id: string; first_name: string; last_name: string; middle_name: string; birth_date: string}
    | undefined;

  if (!userRow) return null;

  let row = db.prepare('SELECT * FROM legal_passports WHERE user_id = ?').get(userId) as
    | {
        user_id: string;
        xp: number;
        articles_read: number;
        lessons_completed: number;
        quizzes_passed: number;
        documents_created: number;
        badges_json: string;
        completed_lessons_json: string;
        read_articles_json: string;
        started_at: string;
      }
    | undefined;

  if (!row) {
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO legal_passports (user_id, xp, articles_read, lessons_completed, quizzes_passed, documents_created, badges_json, completed_lessons_json, read_articles_json, started_at, updated_at)
       VALUES (?, 20, 0, 0, 0, 0, '["FIRST_STEP"]', '[]', '[]', ?, ?)`
    ).run(userId, now, now);
    row = db.prepare('SELECT * FROM legal_passports WHERE user_id = ?').get(userId) as any;
  }

  const badges = JSON.parse(row!.badges_json || '[]') as string[];
  const completedLessons = JSON.parse(row!.completed_lessons_json || '[]') as string[];
  const readArticles = JSON.parse(row!.read_articles_json || '[]') as string[];
  const lvl = resolvePassportLevel(row!.xp);
  const birthYear = new Date(userRow.birth_date).getUTCFullYear();
  const isMinor = new Date().getUTCFullYear() - birthYear < 18;

  return {
    userId,
    fullName: [userRow.last_name, userRow.first_name, userRow.middle_name].filter(Boolean).join(' '),
    xp: row!.xp,
    level: lvl.level,
    levelCode: lvl.levelCode,
    nextLevelXp: lvl.nextLevelXp,
    articlesRead: row!.articles_read,
    lessonsCompleted: row!.lessons_completed,
    quizzesPassed: row!.quizzes_passed,
    documentsCreated: row!.documents_created,
    badges,
    completedLessons,
    readArticles,
    startedAt: row!.started_at,
    isMinor,
  };
}

export function awardPassportProgress(params: {
  userId: string;
  action: 'READ_ARTICLE' | 'COMPLETE_LESSON' | 'PASS_QUIZ' | 'CREATE_DOCUMENT';
  itemId?: string;
}): LegalPassportData | null {
  const curr = getOrCreateLegalPassport(params.userId);
  if (!curr) return null;

  let xp = curr.xp;
  let articlesRead = curr.articlesRead;
  let lessonsCompleted = curr.lessonsCompleted;
  let quizzesPassed = curr.quizzesPassed;
  let documentsCreated = curr.documentsCreated;
  const badges = new Set(curr.badges);
  const completedLessons = new Set(curr.completedLessons);
  const readArticles = new Set(curr.readArticles);

  if (params.action === 'READ_ARTICLE') {
    if (!params.itemId || !readArticles.has(params.itemId)) {
      if (params.itemId) readArticles.add(params.itemId);
      articlesRead += 1;
      xp += 15;
    }
    if (articlesRead >= 3) badges.add('CONSTITUTION_READER');
  } else if (params.action === 'COMPLETE_LESSON') {
    if (!params.itemId || !completedLessons.has(params.itemId)) {
      if (params.itemId) completedLessons.add(params.itemId);
      lessonsCompleted += 1;
      xp += 35;
    }
    if (lessonsCompleted >= 2) badges.add('LAW_SCHOLAR');
  } else if (params.action === 'PASS_QUIZ') {
    quizzesPassed += 1;
    xp += 25;
    badges.add('QUIZ_STARTER');
  } else if (params.action === 'CREATE_DOCUMENT') {
    documentsCreated += 1;
    xp += 30;
    badges.add('RIGHTS_DEFENDER');
  }

  if (curr.isMinor) {
    badges.add('YOUNG_CITIZEN');
  }

  db.prepare(
    `UPDATE legal_passports
     SET xp = ?, articles_read = ?, lessons_completed = ?, quizzes_passed = ?, documents_created = ?,
         badges_json = ?, completed_lessons_json = ?, read_articles_json = ?, updated_at = ?
     WHERE user_id = ?`
  ).run(
    xp,
    articlesRead,
    lessonsCompleted,
    quizzesPassed,
    documentsCreated,
    JSON.stringify(Array.from(badges)),
    JSON.stringify(Array.from(completedLessons)),
    JSON.stringify(Array.from(readArticles)),
    new Date().toISOString(),
    params.userId
  );

  return getOrCreateLegalPassport(params.userId);
}

const PASSPORT_BADGE_LABELS: Record<string, {ru: string; kk: string}> = {
  FIRST_STEP: {ru: 'Первый шаг', kk: 'Алғашқы қадам'},
  CONSTITUTION_READER: {ru: 'Читатель Конституции', kk: 'Конституция оқырманы'},
  LAW_SCHOLAR: {ru: 'Выпускник Академии', kk: 'Академия түлегі'},
  QUIZ_STARTER: {ru: 'Знаток права', kk: 'Құқық білгірі'},
  RIGHTS_DEFENDER: {ru: 'Практик документов', kk: 'Құжат шебері'},
  YOUNG_CITIZEN: {ru: 'Юный гражданин РК', kk: 'Жас азамат'},
};

export async function generatePassportPdf(
  passport: LegalPassportData,
  language: 'ru' | 'kk' = 'ru'
): Promise<Buffer> {
  const isKk = language === 'kk';

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({size: 'A5', layout: 'landscape', margin: 36});
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const hasRegular = fs.existsSync(REGULAR_FONT);
    const hasBold = fs.existsSync(BOLD_FONT);
    if (hasRegular) doc.registerFont('Main', REGULAR_FONT);
    if (hasBold) doc.registerFont('MainBold', BOLD_FONT);
    const fReg = hasRegular ? 'Main' : 'Helvetica';
    const fBold = hasBold ? 'MainBold' : 'Helvetica-Bold';

    doc.rect(18, 18, doc.page.width - 36, doc.page.height - 36).lineWidth(2.5).stroke('#B8860B');
    doc
      .font(fBold)
      .fontSize(11)
      .fillColor('#B8860B')
      .text(
        isKk ? 'ҚАЛҚАН · ҚР АЗАМАТЫНЫҢ ҚҰҚЫҚТЫҚ ПАСПОРТЫ' : 'ҚАЛҚАН · ПРАВОВОЙ ПАСПОРТ ГРАЖДАНИНА',
        36,
        38
      );
    doc.moveDown(0.8);
    doc.font(fBold).fontSize(20).fillColor('#14213D').text(passport.fullName);
    doc.moveDown(0.4);
    const lvlNames: Record<string, string> = isKk
      ? {
          NOVICE: '1-деңгей — Жаңадан бастаушы',
          SCHOLAR: '2-деңгей — Білгір',
          DEFENDER: '3-деңгей — Қорғаушы',
          EXPERT: '4-деңгей — Сарапшы',
        }
      : {
          NOVICE: 'Уровень 1 — Новичок',
          SCHOLAR: 'Уровень 2 — Знаток',
          DEFENDER: 'Уровень 3 — Защитник',
          EXPERT: 'Уровень 4 — Эксперт',
        };
    doc.font(fBold).fontSize(13).fillColor('#1D4ED8').text(`${lvlNames[passport.levelCode]} (${passport.xp} XP)`);
    doc.moveDown(0.8);

    const badgeText =
      passport.badges
        .map((b) => (PASSPORT_BADGE_LABELS[b] ? (isKk ? PASSPORT_BADGE_LABELS[b].kk : PASSPORT_BADGE_LABELS[b].ru) : b))
        .join(', ') || (isKk ? 'Алғашқы қадам' : 'Первые шаги');

    const startedDate = new Date(passport.startedAt).toLocaleDateString(isKk ? 'kk-KZ' : 'ru-KZ');

    doc
      .font(fReg)
      .fontSize(11)
      .fillColor('#14213D')
      .text(
        isKk
          ? `Оқылған Конституция және кодекс баптары: ${passport.articlesRead}`
          : `Прочитано статей Конституции и кодексов: ${passport.articlesRead}`
      )
      .text(
        isKk
          ? `Академияда өткен сабақтар: ${passport.lessonsCompleted}`
          : `Пройдено уроков Академии: ${passport.lessonsCompleted}`
      )
      .text(isKk ? `Сәтті викториналар: ${passport.quizzesPassed}` : `Успешных викторин: ${passport.quizzesPassed}`)
      .text(
        isKk
          ? `Дайындалған құжат жобалары: ${passport.documentsCreated}`
          : `Подготовлено проектов документов: ${passport.documentsCreated}`
      )
      .text(isKk ? `Жетістіктер: ${badgeText}` : `Достижения: ${badgeText}`)
      .moveDown(0.6)
      .fontSize(9.5)
      .fillColor('#4B5563')
      .text(isKk ? `Оқу басталған күн: ${startedDate}` : `Дата начала обучения: ${startedDate}`)
      .text(
        isKk
          ? '«Конституция — Қазақстан халқының құқықтық паспорты»'
          : '«Конституция — правовой паспорт народа Казахстана»'
      );

    // Archival circular QALQAN seal stamp in bottom-right corner
    const sx = doc.page.width - 88;
    const sy = doc.page.height - 84;
    doc.save();
    doc.opacity(0.26);
    doc.circle(sx, sy, 30).lineWidth(1.4).stroke('#B8860B');
    doc.circle(sx, sy, 25).lineWidth(0.7).dash(2, {space: 2}).stroke('#B8860B');
    doc.undash();
    doc.font(fBold).fontSize(7).fillColor('#B8860B').text('ҚАЛҚАН', sx - 25, sy - 8, {width: 50, align: 'center'});
    doc
      .font(fReg)
      .fontSize(5.5)
      .fillColor('#B8860B')
      .text(isKk ? 'ТЕКСЕРІЛДІ' : 'ПРОВЕРЕНО', sx - 25, sy + 2, {width: 50, align: 'center'});
    doc.restore();

    doc.end();
  });
}
