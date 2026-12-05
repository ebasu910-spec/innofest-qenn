import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import bcrypt from 'bcryptjs';
import {KNOWLEDGE_SEED_ARTICLES} from '../shared/knowledgeSeed.ts';
import {
  computeSmoothedRating,
  createSeededRandom,
  generateLawyerStats,
  PROJECT_LAUNCH_DATE,
  validateLawyer,
} from '../shared/lawyerStats.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, {recursive: true});
}

const DB_PATH = path.join(DATA_DIR, 'zakon.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    role TEXT NOT NULL CHECK(role IN ('USER','LAWYER','COMPANY_ADMIN','ADMIN')),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    middle_name TEXT NOT NULL DEFAULT '',
    birth_date TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    phone_verified INTEGER NOT NULL DEFAULT 0,
    email_verified INTEGER NOT NULL DEFAULT 0,
    sms_code TEXT,
    email_token TEXT,
    language TEXT NOT NULL DEFAULT 'ru',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS companies (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    bin TEXT NOT NULL UNIQUE,
    city TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    public_phone TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','APPROVED','REJECTED')),
    rejection_reason TEXT,
    rating_avg REAL NOT NULL DEFAULT 0,
    reviews_count INTEGER NOT NULL DEFAULT 0,
    admin_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (admin_user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS lawyer_profiles (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE,
    experience_years INTEGER NOT NULL DEFAULT 0,
    specialization_json TEXT NOT NULL DEFAULT '[]',
    city TEXT NOT NULL DEFAULT 'Астана',
    bio TEXT NOT NULL DEFAULT '',
    license_number TEXT NOT NULL DEFAULT '',
    company_id TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','APPROVED','REJECTED')),
    rejection_reason TEXT,
    rating_avg REAL NOT NULL DEFAULT 0,
    reviews_count INTEGER NOT NULL DEFAULT 0,
    public_phone TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS verification_documents (
    id TEXT PRIMARY KEY,
    owner_user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    file_key TEXT NOT NULL,
    original_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','APPROVED','REJECTED')),
    reviewed_by TEXT,
    reviewed_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    lawyer_id TEXT,
    company_id TEXT,
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    text TEXT NOT NULL,
    case_category TEXT NOT NULL,
    moderation_status TEXT NOT NULL DEFAULT 'APPROVED' CHECK(moderation_status IN ('APPROVED','HIDDEN')),
    created_at TEXT NOT NULL,
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (lawyer_id) REFERENCES lawyer_profiles(id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS review_reports (
    id TEXT PRIMARY KEY,
    review_id TEXT NOT NULL,
    reporter_user_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN','RESOLVED')),
    created_at TEXT NOT NULL,
    FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS lawyer_cases (
    id TEXT PRIMARY KEY,
    lawyer_id TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    result TEXT NOT NULL CHECK(result IN ('WON','LOST','SETTLED')),
    date TEXT NOT NULL,
    category TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (lawyer_id) REFERENCES lawyer_profiles(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS user_cases (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    session_id TEXT,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Общее право',
    status TEXT NOT NULL DEFAULT 'OPEN',
    summary TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS case_timeline_events (
    id TEXT PRIMARY KEY,
    user_case_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    due_date TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_case_id) REFERENCES user_cases(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chat_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    mode TEXT NOT NULL CHECK(mode IN ('LEARN','DEFEND','LAWYER_SEARCH')),
    title TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    sender TEXT NOT NULL CHECK(sender IN ('USER','BOT')),
    text TEXT NOT NULL,
    structured_json TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS generated_documents (
    id TEXT PRIMARY KEY,
    user_case_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    recipient TEXT NOT NULL,
    sender TEXT NOT NULL,
    facts TEXT NOT NULL,
    legal_basis TEXT NOT NULL,
    request TEXT NOT NULL,
    attachments TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_case_id) REFERENCES user_cases(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY,
    owner_user_id TEXT NOT NULL,
    target_type TEXT NOT NULL CHECK(target_type IN ('PRIVATE_LAWYER','LAW_COMPANY')),
    period TEXT NOT NULL CHECK(period IN ('MONTHLY','YEARLY')),
    seats_tier TEXT NOT NULL,
    seats_limit INTEGER NOT NULL,
    price_kzt INTEGER NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('ACTIVE','EXPIRED')),
    starts_at TEXT NOT NULL,
    ends_at TEXT NOT NULL,
    auto_renew INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS vacancies (
    id TEXT PRIMARY KEY,
    owner_user_id TEXT NOT NULL,
    lawyer_id TEXT,
    company_id TEXT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    city TEXT NOT NULL,
    price_label TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    channel TEXT NOT NULL CHECK(channel IN ('SMS','EMAIL')),
    recipient TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS knowledge_articles (
    id TEXT PRIMARY KEY,
    act_code TEXT NOT NULL,
    act_name_ru TEXT NOT NULL,
    act_name_kk TEXT NOT NULL,
    section_num TEXT NOT NULL,
    section_title_ru TEXT NOT NULL,
    section_title_kk TEXT NOT NULL,
    article_num TEXT NOT NULL,
    title_ru TEXT NOT NULL,
    title_kk TEXT NOT NULL,
    text_ru TEXT NOT NULL,
    text_kk TEXT NOT NULL,
    simple_ru TEXT NOT NULL,
    simple_kk TEXT NOT NULL,
    keywords TEXT NOT NULL,
    adilet_url TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_bookmarks (
    user_id TEXT NOT NULL,
    article_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, article_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (article_id) REFERENCES knowledge_articles(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS legal_passports (
    user_id TEXT PRIMARY KEY,
    xp INTEGER NOT NULL DEFAULT 0,
    articles_read INTEGER NOT NULL DEFAULT 0,
    lessons_completed INTEGER NOT NULL DEFAULT 0,
    quizzes_passed INTEGER NOT NULL DEFAULT 0,
    documents_created INTEGER NOT NULL DEFAULT 0,
    badges_json TEXT NOT NULL DEFAULT '[]',
    completed_lessons_json TEXT NOT NULL DEFAULT '[]',
    read_articles_json TEXT NOT NULL DEFAULT '[]',
    started_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS bot_feedback (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    session_id TEXT,
    message_id TEXT,
    vote TEXT NOT NULL CHECK(vote IN ('UP','DOWN')),
    comment TEXT NOT NULL DEFAULT '',
    question_text TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bot_analytics_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    language TEXT NOT NULL,
    category TEXT NOT NULL,
    mode TEXT NOT NULL,
    converted_to_doc INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_lawyer_rating ON lawyer_profiles(rating_avg DESC);
  CREATE INDEX IF NOT EXISTS idx_lawyer_user ON lawyer_profiles(user_id);
  CREATE INDEX IF NOT EXISTS idx_lawyer_spec ON lawyer_profiles(specialization_json);
  CREATE INDEX IF NOT EXISTS idx_company_rating ON companies(rating_avg DESC);
  CREATE INDEX IF NOT EXISTS idx_user_cases_user ON user_cases(user_id);
  CREATE INDEX IF NOT EXISTS idx_user_cases_created ON user_cases(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_chat_sessions_user ON chat_sessions(user_id, updated_at DESC);
  CREATE INDEX IF NOT EXISTS idx_reviews_lawyer ON reviews(lawyer_id);
  CREATE INDEX IF NOT EXISTS idx_reviews_company ON reviews(company_id);
  CREATE INDEX IF NOT EXISTS idx_knowledge_act ON knowledge_articles(act_code);
`);

// Safe migration for pre-existing reviews table without moderation_status column
try {
  db.exec(`ALTER TABLE reviews ADD COLUMN moderation_status TEXT NOT NULL DEFAULT 'APPROVED'`);
} catch {
  // column already exists
}

try {
  db.exec(`ALTER TABLE bot_analytics_logs ADD COLUMN user_id TEXT`);
} catch {
  // column already exists
}

// Safe migrations for bilingual (kk) columns on companies, lawyer_profiles, and vacancies
const bilingualMigrations = [
  `ALTER TABLE companies ADD COLUMN name_kk TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE companies ADD COLUMN city_kk TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE companies ADD COLUMN description_kk TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE lawyer_profiles ADD COLUMN specialization_kk_json TEXT NOT NULL DEFAULT '[]'`,
  `ALTER TABLE lawyer_profiles ADD COLUMN city_kk TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE lawyer_profiles ADD COLUMN bio_kk TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE vacancies ADD COLUMN title_kk TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE vacancies ADD COLUMN description_kk TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE vacancies ADD COLUMN category_kk TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE vacancies ADD COLUMN city_kk TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE lawyer_profiles ADD COLUMN birth_year INTEGER NOT NULL DEFAULT 1985`,
  `ALTER TABLE lawyer_profiles ADD COLUMN career_start_year INTEGER NOT NULL DEFAULT 2015`,
  `ALTER TABLE lawyer_profiles ADD COLUMN license_issued_year INTEGER NOT NULL DEFAULT 2016`,
  `ALTER TABLE lawyer_profiles ADD COLUMN cases_closed INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE lawyer_profiles ADD COLUMN cases_won INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE lawyer_profiles ADD COLUMN cases_lost INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE lawyer_profiles ADD COLUMN cases_settled INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE lawyer_profiles ADD COLUMN cases_active INTEGER NOT NULL DEFAULT 2`,
  `ALTER TABLE lawyer_profiles ADD COLUMN rating_raw REAL NOT NULL DEFAULT 0`,
  `ALTER TABLE lawyer_profiles ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 1`,
  `ALTER TABLE companies ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 1`,
];
for (const sql of bilingualMigrations) {
  try {
    db.exec(sql);
  } catch {
    // column already exists
  }
}

export function seedKnowledgeBase(): void {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO knowledge_articles (
      id, act_code, act_name_ru, act_name_kk, section_num, section_title_ru, section_title_kk,
      article_num, title_ru, title_kk, text_ru, text_kk, simple_ru, simple_kk,
      keywords, adilet_url, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const a of KNOWLEDGE_SEED_ARTICLES) {
    stmt.run(
      a.id,
      a.actCode,
      a.actNameRu,
      a.actNameKk,
      a.sectionNum,
      a.sectionTitleRu,
      a.sectionTitleKk,
      a.articleNum,
      a.titleRu,
      a.titleKk,
      a.textRu,
      a.textKk,
      a.simpleRu,
      a.simpleKk,
      a.keywords,
      a.adiletUrl,
      a.updatedAt
    );
  }
}

export function seedInitialData(): void {
  seedKnowledgeBase();

  const existingUsersCount = (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as {cnt: number}).cnt;
  const now = new Date().toISOString();
  const oneYearLater = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
  const demoPasswordHash = bcrypt.hashSync('Demo12345', 10);
  const seededPlaceholderHash = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 8);

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, role, first_name, last_name, middle_name, birth_date, phone, email, password_hash, phone_verified, email_verified, language, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 'ru', ?)
  `);

  // Demo accounts for Jury Demonstration (documented in README.md)
  insertUser.run('demo-minor-15', 'USER', 'Алихан', 'Нурланов', 'Ерланович', '2011-05-14', '+77081110015', 'minor15@zakon.kz', demoPasswordHash, now);
  insertUser.run('demo-adult-1', 'USER', 'Айдана', 'Сагындыкова', 'Маратовна', '1993-08-22', '+77081110018', 'adult@zakon.kz', demoPasswordHash, now);

  db.prepare(`
    INSERT OR IGNORE INTO legal_passports (user_id, xp, articles_read, lessons_completed, quizzes_passed, documents_created, badges_json, completed_lessons_json, read_articles_json, started_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'demo-adult-1',
    120,
    3,
    2,
    2,
    1,
    JSON.stringify(['CONSTITUTION_READER', 'QUIZ_STARTER']),
    JSON.stringify(['lesson-constitution-basics', 'lesson-labor-rights']),
    JSON.stringify(['const-1', 'const-13', 'const-24']),
    now,
    now
  );

  db.prepare(`
    INSERT OR IGNORE INTO legal_passports (user_id, xp, articles_read, lessons_completed, quizzes_passed, documents_created, badges_json, completed_lessons_json, read_articles_json, started_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'demo-minor-15',
    65,
    2,
    1,
    1,
    0,
    JSON.stringify(['YOUNG_CITIZEN']),
    JSON.stringify(['lesson-child-safety']),
    JSON.stringify(['const-1', 'const-30']),
    now,
    now
  );

  // Always ensure bilingual kk translations are backfilled on seeded directory rows
  const seedCompaniesKk: Array<{id: string; nameKk: string; cityKk: string; descriptionKk: string}> = [
    {
      id: 'comp-adal-zan',
      nameKk: '«Адал Заң» заңгерлер алқасы',
      cityKk: 'Астана',
      descriptionKk: 'ҚР соттарында конституциялық, еңбек, отбасы және азаматтық даулар бойынша елорданың жетекші адвокаттар мен заңгерлер алқасы.',
    },
    {
      id: 'comp-almaty-pravo',
      nameKk: '«Almaty Qorgau» құқықтық орталығы',
      cityKk: 'Алматы',
      descriptionKk: 'Тұтынушылардың құқықтарын қорғау, мемлекеттік органдармен әкімшілік даулар (ҚР ӘРПК) және корпоративтік құқық бойынша мамандану.',
    },
    {
      id: 'comp-shymkent-fenix',
      nameKk: '«Түркістан Заң» заң фирмасы',
      cityKk: 'Шымкент',
      descriptionKk: 'Отбасы даулары, мұрагерлік, жер құқығы және сотқа дейінгі тергеп-тексеру сатысында қылмыстық істерді сүйемелдеу.',
    },
    {
      id: 'comp-karaganda-lex',
      nameKk: '«Сарыарқа Lex» адвокаттар кеңсесі',
      cityKk: 'Қарағанды',
      descriptionKk: 'Өнеркәсіптік кәсіпорын қызметкерлерін қорғау, зейнетақы және тұрғын үй даулары, соттарда өкілдік ету.',
    },
  ];

  const seedLawyersKk: Array<{id: string; specsKk: string[]; cityKk: string; bioKk: string}> = [
    {
      id: 'law-1',
      specsKk: ['Еңбек құқығы', 'Конституциялық құқықтар', 'Әкімшілік даулар'],
      cityKk: 'Астана',
      bioKk: '16 жылдық өтілі бар адвокат. Жұмысқа қайта орналастыру, жалақыны өндіру және ҚР ӘРПК бойынша мемлекеттік органдардың әрекеттеріне шағымдану істері бойынша сотта өкілдік етеді.',
    },
    {
      id: 'law-2',
      specsKk: ['Отбасы құқығы', 'Азаматтық құқық', 'Тұтынушылар құқығын қорғау'],
      cityKk: 'Астана',
      bioKk: 'Қазақстан Республикасындағы отбасы даулары, алимент өндіру, мүлікті бөлу және тұтынушылардың құқықтарын қорғау жөніндегі маман.',
    },
    {
      id: 'law-3',
      specsKk: ['Қылмыстық құқық', 'ЖКО және ҚР ӘҚБтК', 'Азаматтық құқық'],
      cityKk: 'Алматы',
      bioKk: 'Қылмыстық істер және әкімшілік құқық бұзушылық істері (ҚР ӘҚБтК) бойынша қорғау, айыппұлдарды даулау және жүргізушілердің құқықтарын қорғау.',
    },
    {
      id: 'law-4',
      specsKk: ['Әкімшілік даулар', 'Салық құқығы', 'Еңбек құқығы'],
      cityKk: 'Алматы',
      bioKk: 'Мемлекеттік органдарға қарсы күрделі әкімшілік талап-арыздарды жүргізу, бизнес пен қызметкерлердің құқықтарын қорғау.',
    },
    {
      id: 'law-5',
      specsKk: ['Тұрғын үй құқығы', 'Жер құқығы', 'Дербес деректерді қорғау'],
      cityKk: 'Шымкент',
      bioKk: 'Тұрғын үй, үлестік құрылыс, жер даулары және ҚР азаматтарының дербес деректерін қорғау бойынша жеке практикадағы заң кеңесшісі.',
    },
    {
      id: 'law-6',
      specsKk: ['Еңбек құқығы', 'Әлеуметтік қамсыздандыру', 'Тұрғын үй құқығы'],
      cityKk: 'Қарағанды',
      bioKk: 'Кәсіпорын қызметкерлеріне заң көмегі, жалақы берешегі мен зейнетақы аударымдарын өндіріп алу.',
    },
    {
      id: 'law-7',
      specsKk: ['Азаматтық құқық', 'Қарыздар мен несиелер', 'Атқарушылық іс жүргізу'],
      cityKk: 'Ақтөбе',
      bioKk: 'Несиелерді қайта құрылымдау, жеке сот орындаушыларының заңсыз әрекеттеріне шағымдану, жеке тұлғалардың банкроттығы.',
    },
    {
      id: 'law-8',
      specsKk: ['Тұтынушылар құқығын қорғау', 'Цифрлық құқық', 'Отбасы құқығы'],
      cityKk: 'Алматы',
      bioKk: 'Маркетплейстерден алынған сапасыз тауарларды қайтару, құрылыс салушылармен даулар және отбасы құқығы.',
    },
  ];

  const seedVacanciesKk: Array<{id: string; titleKk: string; descKk: string; categoryKk: string; cityKk: string}> = [
    {
      id: 'vac-1',
      titleKk: 'Еңбек даулары бойынша сотта өкілдік ету (ҚР ЕК 159–161-баптары)',
      descKk: 'Еңбек шартын толық талдау, сотқа дейінгі талап-хат дайындау және шешім орындалғанға дейін істі сотта сүйемелдеу.',
      categoryKk: 'Еңбек құқығы',
      cityKk: 'Астана',
    },
    {
      id: 'vac-2',
      titleKk: 'Отбасы адвокаты: алимент, неке бұзу, баланың тұрғылықты жерін айқындау',
      descKk: 'Отбасы дауларын сыпайы сүйемелдеу, талап-арыздар мен келісімдерді дайындау.',
      categoryKk: 'Отбасы құқығы',
      cityKk: 'Астана',
    },
    {
      id: 'vac-3',
      titleKk: 'ЖКО істері бойынша қорғау және ҚР ӘҚБтК айыппұлдарына шағымдану',
      descKk: 'Шұғыл шығу, іс материалдарын бағалау, әкімшілік сотта қаулыларға шағымдану.',
      categoryKk: 'ЖКО және ҚР ӘҚБтК',
      cityKk: 'Алматы',
    },
    {
      id: 'vac-4',
      titleKk: 'Жылжымайтын мүлікті заңды тексеру және құрылыс салушылармен даулар',
      descKk: 'Шарттардың құқықтық аудиті, тұрғын үйді тапсыру мерзімін кешіктіргені үшін тұрақсыздық айыбын өндіру.',
      categoryKk: 'Тұрғын үй құқығы',
      cityKk: 'Шымкент',
    },
    {
      id: 'vac-5',
      titleKk: 'Өнеркәсіптік кәсіпорын қызметкерлерінің құқықтарын қорғау',
      descKk: 'Жалақы, демалыс ақысын өндіру, денсаулыққа келтірілген зиянды өтеу.',
      categoryKk: 'Еңбек құқығы',
      cityKk: 'Қарағанды',
    },
    {
      id: 'vac-6',
      titleKk: 'Қарыздарды қайта құрылымдау және ЖСО заңсыз әрекеттерінен қорғау',
      descKk: 'Жалақы карталарынан тыйымды алу және банкроттық рәсімін сүйемелдеу.',
      categoryKk: 'Қарыздар мен несиелер',
      cityKk: 'Ақтөбе',
    },
  ];

  const syncRealisticDirectorySeed = () => {
    const v7VersionRow = db
      .prepare(`SELECT value FROM system_settings WHERE key = 'v7_directory_seed_version'`)
      .get() as {value: string} | undefined;
    if (v7VersionRow?.value === 'v7.1') {
      return;
    }

    const currentYear = 2026;
    const rng = createSeededRandom(20260711);

    const upsertUser = db.prepare(`
      INSERT INTO users (id, role, first_name, last_name, middle_name, birth_date, phone, email, password_hash, phone_verified, email_verified, language, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 'ru', ?)
      ON CONFLICT(id) DO UPDATE SET
        role = excluded.role,
        first_name = excluded.first_name,
        last_name = excluded.last_name,
        middle_name = excluded.middle_name,
        birth_date = excluded.birth_date,
        phone = excluded.phone,
        email = excluded.email,
        created_at = excluded.created_at
    `);

    const upsertCompany = db.prepare(`
      INSERT INTO companies (
        id, name, name_kk, bin, city, city_kk, description, description_kk, public_phone,
        status, rating_avg, reviews_count, admin_user_id, is_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'APPROVED', 0, 0, ?, 1, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        name_kk = excluded.name_kk,
        bin = excluded.bin,
        city = excluded.city,
        city_kk = excluded.city_kk,
        description = excluded.description,
        description_kk = excluded.description_kk,
        public_phone = excluded.public_phone,
        status = 'APPROVED',
        admin_user_id = excluded.admin_user_id,
        is_demo = 1,
        created_at = excluded.created_at
    `);

    const upsertLawyer = db.prepare(`
      INSERT INTO lawyer_profiles (
        id, user_id, birth_year, career_start_year, license_issued_year, experience_years,
        specialization_json, specialization_kk_json, city, city_kk, bio, bio_kk,
        license_number, company_id, status, rating_avg, rating_raw, reviews_count,
        cases_closed, cases_won, cases_lost, cases_settled, cases_active,
        public_phone, is_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'APPROVED', ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT(id) DO UPDATE SET
        birth_year = excluded.birth_year,
        career_start_year = excluded.career_start_year,
        license_issued_year = excluded.license_issued_year,
        experience_years = excluded.experience_years,
        specialization_json = excluded.specialization_json,
        specialization_kk_json = excluded.specialization_kk_json,
        city = excluded.city,
        city_kk = excluded.city_kk,
        bio = excluded.bio,
        bio_kk = excluded.bio_kk,
        license_number = excluded.license_number,
        company_id = excluded.company_id,
        status = 'APPROVED',
        rating_avg = excluded.rating_avg,
        rating_raw = excluded.rating_raw,
        reviews_count = excluded.reviews_count,
        cases_closed = excluded.cases_closed,
        cases_won = excluded.cases_won,
        cases_lost = excluded.cases_lost,
        cases_settled = excluded.cases_settled,
        cases_active = excluded.cases_active,
        public_phone = excluded.public_phone,
        is_demo = 1,
        created_at = excluded.created_at
    `);

    const insertSubscription = db.prepare(`
      INSERT OR IGNORE INTO subscriptions (id, owner_user_id, target_type, period, seats_tier, seats_limit, price_kzt, status, starts_at, ends_at, auto_renew, created_at)
      VALUES (?, ?, ?, 'YEARLY', ?, ?, ?, 'ACTIVE', ?, ?, 1, ?)
    `);

    const insertReview = db.prepare(`
      INSERT INTO reviews (id, author_id, author_name, lawyer_id, company_id, rating, text, case_category, moderation_status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'APPROVED', ?)
      ON CONFLICT(id) DO UPDATE SET
        rating = excluded.rating,
        text = excluded.text,
        case_category = excluded.case_category,
        lawyer_id = excluded.lawyer_id,
        company_id = excluded.company_id,
        moderation_status = 'APPROVED',
        created_at = excluded.created_at
    `);

    const insertLawyerCase = db.prepare(`
      INSERT OR REPLACE INTO lawyer_cases (id, lawyer_id, title, summary, result, date, category, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertVacancy = db.prepare(`
      INSERT OR IGNORE INTO vacancies (id, owner_user_id, lawyer_id, company_id, title, title_kk, description, description_kk, category, category_kk, city, city_kk, price_label, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    // Citizen reviewers with varied non-sequential phone numbers
    const reviewers = [
      {id: 'seed-rev-1', firstName: 'Асхат', lastName: 'Сериков', middleName: 'Нурланович', birthDate: '1991-05-12', phone: '+77014928173', email: 'askhat.s@example.kz'},
      {id: 'seed-rev-2', firstName: 'Динара', lastName: 'Касымова', middleName: 'Болатовна', birthDate: '1988-09-21', phone: '+77058273914', email: 'dinara.k@example.kz'},
      {id: 'seed-rev-3', firstName: 'Марат', lastName: 'Есенов', middleName: 'Талгатович', birthDate: '1984-12-03', phone: '+77026394815', email: 'marat.e@example.kz'},
      {id: 'seed-rev-4', firstName: 'Гульнара', lastName: 'Абишева', middleName: 'Сериковна', birthDate: '1992-07-15', phone: '+77479153826', email: 'gulnara.a@example.kz'},
      {id: 'seed-rev-5', firstName: 'Кайрат', lastName: 'Молдабеков', middleName: 'Серикович', birthDate: '1986-02-18', phone: '+77713847295', email: 'kairat.m@example.kz'},
      {id: 'seed-rev-6', firstName: 'Асем', lastName: 'Жаксылыкова', middleName: 'Бауржановна', birthDate: '1995-11-08', phone: '+77756482913', email: 'asem.zh@example.kz'},
    ];
    for (const rv of reviewers) {
      upsertUser.run(rv.id, 'USER', rv.firstName, rv.lastName, rv.middleName, rv.birthDate, rv.phone, rv.email, seededPlaceholderHash, PROJECT_LAUNCH_DATE);
    }

    // 5 Verified Demo Law Companies (clearly demo BINs starting with 0000 and non-sequential phones)
    const companies = [
      {
        userId: 'seed-comp-admin-1',
        companyId: 'comp-adal-zan',
        firstName: 'Ержан',
        lastName: 'Сулейменов',
        middleName: 'Маратович',
        birthDate: '1984-03-14',
        phone: '+77018472914',
        email: 'office@adalzan.kz',
        name: 'Юридическая коллегия «Адал Заң»',
        nameKk: '«Адал Заң» заңгерлер алқасы',
        bin: '000018040192',
        city: 'Астана',
        cityKk: 'Астана',
        description: 'Ведущая коллегия адвокатов и юристов столицы по конституционным, трудовым, семейным и гражданским спорам в судах РК.',
        descriptionKk: 'ҚР соттарында конституциялық, еңбек, отбасы және азаматтық даулар бойынша елорданың жетекші адвокаттар мен заңгерлер алқасы.',
        seatsTier: 'UP_TO_15',
        seatsLimit: 15,
        price: 912000,
        registeredAt: '2025-02-10T09:00:00.000Z',
      },
      {
        userId: 'seed-comp-admin-2',
        companyId: 'comp-almaty-pravo',
        firstName: 'Айгуль',
        lastName: 'Нурпеисова',
        middleName: 'Кайратовна',
        birthDate: '1982-11-04',
        phone: '+77023948162',
        email: 'info@almatypravo.kz',
        name: 'Правовой центр «Almaty Qorgau»',
        nameKk: '«Almaty Qorgau» құқықтық орталығы',
        bin: '000019080247',
        city: 'Алматы',
        cityKk: 'Алматы',
        description: 'Специализация на защите прав потребителей, административных спорах с госорганами (АППК РК) и корпоративном праве.',
        descriptionKk: 'Тұтынушылардың құқықтарын қорғау, мемлекеттік органдармен әкімшілік даулар (ҚР ӘРПК) және корпоративтік құқық бойынша мамандану.',
        seatsTier: 'UP_TO_15',
        seatsLimit: 15,
        price: 912000,
        registeredAt: '2025-02-18T10:15:00.000Z',
      },
      {
        userId: 'seed-comp-admin-3',
        companyId: 'comp-shymkent-fenix',
        firstName: 'Бауыржан',
        lastName: 'Тажибаев',
        middleName: 'Аскарович',
        birthDate: '1985-07-19',
        phone: '+77059284731',
        email: 'contact@shympravo.kz',
        name: 'Юридическая фирма «Түркістан Заң»',
        nameKk: '«Түркістан Заң» заң фирмасы',
        bin: '000020110384',
        city: 'Шымкент',
        cityKk: 'Шымкент',
        description: 'Семейные споры, наследство, земельное право и сопровождение уголовных дел на стадии досудебного расследования.',
        descriptionKk: 'Отбасы даулары, мұрагерлік, жер құқығы және сотқа дейінгі тергеп-тексеру сатысында қылмыстық істерді сүйемелдеу.',
        seatsTier: 'UP_TO_5',
        seatsLimit: 5,
        price: 432000,
        registeredAt: '2025-03-05T11:30:00.000Z',
      },
      {
        userId: 'seed-comp-admin-4',
        companyId: 'comp-karaganda-lex',
        firstName: 'Руслан',
        lastName: 'Кожахметов',
        middleName: 'Аманжолович',
        birthDate: '1980-09-09',
        phone: '+77076193845',
        email: 'team@saryarkalex.kz',
        name: 'Адвокатская контора «Сарыарқа Lex»',
        nameKk: '«Сарыарқа Lex» адвокаттар кеңсесі',
        bin: '000021030518',
        city: 'Караганда',
        cityKk: 'Қарағанды',
        description: 'Защита работников промышленных предприятий, пенсионные и жилищные споры, представительство в судах.',
        descriptionKk: 'Өнеркәсіптік кәсіпорын қызметкерлерін қорғау, зейнетақы және тұрғын үй даулары, соттарда өкілдік ету.',
        seatsTier: 'UP_TO_5',
        seatsLimit: 5,
        price: 432000,
        registeredAt: '2025-03-22T09:45:00.000Z',
      },
      {
        userId: 'seed-comp-admin-5',
        companyId: 'comp-aktobe-qorgau',
        firstName: 'Нурбек',
        lastName: 'Исаев',
        middleName: 'Кайсарович',
        birthDate: '1974-10-12',
        phone: '+77475182964',
        email: 'office@aktobeqorgau.kz',
        name: 'Центр права «Ақтөбе Қорғау»',
        nameKk: '«Ақтөбе Қорғау» құқық орталығы',
        bin: '000022060473',
        city: 'Актобе',
        cityKk: 'Ақтөбе',
        description: 'Защита прав заёмщиков, банкротство физических лиц, оспаривание действий ЧСИ и гражданские споры.',
        descriptionKk: 'Қарыз алушылардың құқықтарын қорғау, жеке тұлғалардың банкроттығы, ЖСО әрекеттеріне шағымдану және азаматтық даулар.',
        seatsTier: 'UP_TO_5',
        seatsLimit: 5,
        price: 432000,
        registeredAt: '2025-04-12T14:00:00.000Z',
      },
    ];

    for (const c of companies) {
      upsertUser.run(c.userId, 'COMPANY_ADMIN', c.firstName, c.lastName, c.middleName, c.birthDate, c.phone, c.email, seededPlaceholderHash, c.registeredAt);
      upsertCompany.run(c.companyId, c.name, c.nameKk, c.bin, c.city, c.cityKk, c.description, c.descriptionKk, c.phone, c.userId, c.registeredAt);
      insertSubscription.run(`sub-${c.companyId}`, c.userId, 'LAW_COMPANY', c.seatsTier, c.seatsLimit, c.price, c.registeredAt, oneYearLater, c.registeredAt);
    }

    // 9 Approved Lawyers (experience 1 to 30 years, non-sequential phones, clearly demo license numbers)
    const lawyerDefinitions = [
      {
        userId: 'seed-law-1',
        lawyerId: 'law-1',
        firstName: 'Ержан',
        lastName: 'Сулейменов',
        middleName: 'Маратович',
        birthDate: '1984-03-14',
        birthYear: 1984,
        careerOffset: 26, // 2010 -> 16 yrs
        phone: '+77014829361',
        email: 'lawyer@zakon.kz',
        hash: demoPasswordHash,
        specs: ['Трудовое право', 'Конституционные права', 'Административные споры'],
        specsKk: ['Еңбек құқығы', 'Конституциялық құқықтар', 'Әкімшілік даулар'],
        city: 'Астана',
        cityKk: 'Астана',
        license: 'KZ-DEMO-4819',
        companyId: 'comp-adal-zan',
        registeredAt: '2025-02-11T10:00:00.000Z',
        reviewRatings: [5, 5, 5, 5, 4, 5, 5, 5, 4, 5, 5, 5, 4, 5, 5, 5],
      },
      {
        userId: 'seed-law-2',
        lawyerId: 'law-2',
        firstName: 'Мадина',
        lastName: 'Ахметова',
        middleName: 'Сериккалиевна',
        birthDate: '1988-06-25',
        birthYear: 1988,
        careerOffset: 25, // 2013 -> 13 yrs
        phone: '+77057391842',
        email: 'm.akhmetova@adalzan.kz',
        hash: seededPlaceholderHash,
        specs: ['Семейное право', 'Гражданское право', 'Защита прав потребителей'],
        specsKk: ['Отбасы құқығы', 'Азаматтық құқық', 'Тұтынушылар құқығын қорғау'],
        city: 'Астана',
        cityKk: 'Астана',
        license: 'KZ-DEMO-7392',
        companyId: 'comp-adal-zan',
        registeredAt: '2025-02-20T11:10:00.000Z',
        reviewRatings: [5, 5, 4, 5, 5, 5, 4, 5, 5, 5, 4],
      },
      {
        userId: 'seed-law-3',
        lawyerId: 'law-3',
        firstName: 'Тимур',
        lastName: 'Бектуров',
        middleName: 'Рустемович',
        birthDate: '1970-01-10',
        birthYear: 1970,
        careerOffset: 26, // 1996 -> 30 yrs
        phone: '+77026194837',
        email: 't.bekturov@almatypravo.kz',
        hash: seededPlaceholderHash,
        specs: ['Уголовное право', 'ДТП и КоАП РК', 'Гражданское право'],
        specsKk: ['Қылмыстық құқық', 'ЖКО және ҚР ӘҚБтК', 'Азаматтық құқық'],
        city: 'Алматы',
        cityKk: 'Алматы',
        license: 'KZ-DEMO-1948',
        companyId: 'comp-almaty-pravo',
        registeredAt: '2025-02-25T13:20:00.000Z',
        reviewRatings: [5, 4, 5, 5, 4, 5, 5, 4, 5, 4, 5, 5, 4, 5, 5, 4, 5, 5, 4, 5, 5, 4, 5, 4],
      },
      {
        userId: 'seed-law-4',
        lawyerId: 'law-4',
        firstName: 'Айгуль',
        lastName: 'Нурпеисова',
        middleName: 'Кайратовна',
        birthDate: '1982-11-04',
        birthYear: 1982,
        careerOffset: 24, // 2006 -> 20 yrs
        phone: '+77773849156',
        email: 'a.nurpeisova@almatypravo.kz',
        hash: seededPlaceholderHash,
        specs: ['Административные споры', 'Налоговое право', 'Трудовое право'],
        specsKk: ['Әкімшілік даулар', 'Салық құқығы', 'Еңбек құқығы'],
        city: 'Алматы',
        cityKk: 'Алматы',
        license: 'KZ-DEMO-3849',
        companyId: 'comp-almaty-pravo',
        registeredAt: '2025-03-04T09:30:00.000Z',
        reviewRatings: [5, 5, 4, 5, 5, 4, 5, 5, 4, 5, 4, 5, 5, 4],
      },
      {
        userId: 'seed-law-5',
        lawyerId: 'law-5',
        firstName: 'Данияр',
        lastName: 'Оспанов',
        middleName: 'Ермекович',
        birthDate: '1991-04-17',
        birthYear: 1991,
        careerOffset: 25, // 2016 -> 10 yrs
        phone: '+77089412763',
        email: 'd.ospanov@shympravo.kz',
        hash: seededPlaceholderHash,
        specs: ['Жилищное право', 'Земельное право', 'Защита персональных данных'],
        specsKk: ['Тұрғын үй құқығы', 'Жер құқығы', 'Дербес деректерді қорғау'],
        city: 'Шымкент',
        cityKk: 'Шымкент',
        license: 'KZ-DEMO-9412',
        companyId: 'comp-shymkent-fenix',
        registeredAt: '2025-03-18T14:40:00.000Z',
        reviewRatings: [5, 4, 5, 4, 5, 4, 5, 4],
      },
      {
        userId: 'seed-law-6',
        lawyerId: 'law-6',
        firstName: 'Сауле',
        lastName: 'Жумабекова',
        middleName: 'Абдуллаевна',
        birthDate: '1987-02-28',
        birthYear: 1987,
        careerOffset: 24, // 2011 -> 15 yrs
        phone: '+77072583914',
        email: 's.zhumabekova@saryarkalex.kz',
        hash: seededPlaceholderHash,
        specs: ['Трудовое право', 'Социальное обеспечение', 'Жилищное право'],
        specsKk: ['Еңбек құқығы', 'Әлеуметтік қамсыздандыру', 'Тұрғын үй құқығы'],
        city: 'Караганда',
        cityKk: 'Қарағанды',
        license: 'KZ-DEMO-2583',
        companyId: 'comp-karaganda-lex',
        registeredAt: '2025-04-02T10:15:00.000Z',
        reviewRatings: [5, 5, 4, 5, 4, 5, 5, 4, 5, 4],
      },
      {
        userId: 'seed-law-7',
        lawyerId: 'law-7',
        firstName: 'Нурбек',
        lastName: 'Исаев',
        middleName: 'Кайсарович',
        birthDate: '1974-10-12',
        birthYear: 1974,
        careerOffset: 24, // 1998 -> 28 yrs
        phone: '+77758146293',
        email: 'n.isayev@aktobelaw.kz',
        hash: seededPlaceholderHash,
        specs: ['Гражданское право', 'Долги и кредиты', 'Исполнительное производство'],
        specsKk: ['Азаматтық құқық', 'Қарыздар мен несиелер', 'Атқарушылық іс жүргізу'],
        city: 'Актобе',
        cityKk: 'Ақтөбе',
        license: 'KZ-DEMO-8146',
        companyId: 'comp-aktobe-qorgau',
        registeredAt: '2025-04-20T12:00:00.000Z',
        reviewRatings: [5, 4, 5, 4, 4, 5, 4, 5, 4, 5, 4, 4],
      },
      {
        userId: 'seed-law-8',
        lawyerId: 'law-8',
        firstName: 'Камила',
        lastName: 'Рахимова',
        middleName: 'Данияровна',
        birthDate: '1995-08-05',
        birthYear: 1995,
        careerOffset: 24, // 2019 -> 7 yrs
        phone: '+77476391825',
        email: 'k.rakhimova@almatypravo.kz',
        hash: seededPlaceholderHash,
        specs: ['Защита прав потребителей', 'Цифровое право', 'Семейное право'],
        specsKk: ['Тұтынушылар құқығын қорғау', 'Цифрлық құқық', 'Отбасы құқығы'],
        city: 'Алматы',
        cityKk: 'Алматы',
        license: 'KZ-DEMO-6391',
        companyId: 'comp-almaty-pravo',
        registeredAt: '2025-06-14T15:00:00.000Z',
        reviewRatings: [5, 4, 5, 4, 5, 4],
      },
      {
        userId: 'seed-law-9',
        lawyerId: 'law-9',
        firstName: 'Арман',
        lastName: 'Бекетов',
        middleName: 'Ермекович',
        birthDate: '2000-03-19',
        birthYear: 2000,
        careerOffset: 25, // 2025 -> 1 yr novice
        phone: '+77715928374',
        email: 'a.beketov@saryarkalex.kz',
        hash: seededPlaceholderHash,
        specs: ['Гражданское право', 'Трудовое право'],
        specsKk: ['Азаматтық құқық', 'Еңбек құқығы'],
        city: 'Караганда',
        cityKk: 'Қарағанды',
        license: 'KZ-DEMO-5928',
        companyId: 'comp-karaganda-lex',
        registeredAt: '2026-08-10T10:30:00.000Z',
        reviewRatings: [5, 5],
      },
    ];

    // Clear previous demo reviews so regenerated realistic set stays clean without orphaned duplicates
    const seededLawyerIds = lawyerDefinitions.map((l) => l.lawyerId);
    const seededCompanyIds = companies.map((c) => c.companyId);
    db.prepare(
      `DELETE FROM reviews WHERE id LIKE 'rev-%' OR lawyer_id IN (${seededLawyerIds.map(() => '?').join(',')})`
    ).run(...seededLawyerIds);

    const caseDatesByLawyer = new Map<string, string[]>();
    caseDatesByLawyer.set('law-1', ['2025-11-10', '2026-01-22']);
    caseDatesByLawyer.set('law-2', ['2026-02-14', '2026-03-01']);
    caseDatesByLawyer.set('law-3', ['2026-01-18']);
    caseDatesByLawyer.set('law-4', ['2026-02-05']);
    caseDatesByLawyer.set('law-5', ['2026-03-10']);
    caseDatesByLawyer.set('law-6', ['2026-02-20']);
    caseDatesByLawyer.set('law-7', ['2026-02-25']);
    caseDatesByLawyer.set('law-8', ['2026-03-04']);
    caseDatesByLawyer.set('law-9', ['2026-09-12']);

    for (const def of lawyerDefinitions) {
      const stats = generateLawyerStats(rng, {
        birthYear: def.birthYear,
        careerOffset: def.careerOffset,
        specializations: def.specs,
        specializationsKk: def.specsKk,
        reviewsCount: def.reviewRatings.length,
        currentYear,
      });

      const ratingSum = def.reviewRatings.reduce((acc, r) => acc + r, 0);
      const ratingRaw = Math.round((ratingSum / def.reviewRatings.length) * 10) / 10;
      const displayRating = computeSmoothedRating(ratingSum, def.reviewRatings.length);

      validateLawyer(
        {
          birthYear: stats.birthYear,
          careerStartYear: stats.careerStartYear,
          licenseIssuedYear: stats.licenseIssuedYear,
          experienceYears: stats.experienceYears,
          casesClosed: stats.casesClosed,
          casesWon: stats.casesWon,
          casesLost: stats.casesLost,
          casesSettled: stats.casesSettled,
          casesActive: stats.casesActive,
          specializations: stats.specializations,
          bio: stats.bio,
          reviewsCount: def.reviewRatings.length,
          ratingAvg: displayRating,
          registeredAt: def.registeredAt,
          caseDates: caseDatesByLawyer.get(def.lawyerId) || [],
        },
        currentYear
      );

      upsertUser.run(def.userId, 'LAWYER', def.firstName, def.lastName, def.middleName, def.birthDate, def.phone, def.email, def.hash, def.registeredAt);
      upsertLawyer.run(
        def.lawyerId,
        def.userId,
        stats.birthYear,
        stats.careerStartYear,
        stats.licenseIssuedYear,
        stats.experienceYears,
        JSON.stringify(stats.specializations),
        JSON.stringify(stats.specializationsKk),
        def.city,
        def.cityKk,
        stats.bio,
        stats.bioKk,
        def.license,
        def.companyId,
        displayRating,
        ratingRaw,
        def.reviewRatings.length,
        stats.casesClosed,
        stats.casesWon,
        stats.casesLost,
        stats.casesSettled,
        stats.casesActive,
        def.phone,
        def.registeredAt
      );

      if (!def.companyId) {
        insertSubscription.run(`sub-${def.lawyerId}`, def.userId, 'PRIVATE_LAWYER', 'SINGLE', 1, 144000, def.registeredAt, oneYearLater, def.registeredAt);
      }

      // Generate realistic past reviews for each lawyer
      def.reviewRatings.forEach((ratingVal, idx) => {
        const revAuthor = reviewers[(idx + def.lawyerId.charCodeAt(def.lawyerId.length - 1)) % reviewers.length];
        const revCat = def.specs[idx % def.specs.length];
        const daysAgo = 12 + idx * 14;
        const createdIso = new Date(Math.max(new Date(def.registeredAt).getTime(), new Date('2026-11-28T12:00:00.000Z').getTime() - daysAgo * 86400000)).toISOString();
        const textPool =
          ratingVal >= 5
            ? [
                `Чёткая и практическая помощь по направлению «${revCat}», все сроки соблюдены по закону РК.`,
                `Грамотная подготовка позиции и документов в рамках категории «${revCat}».`,
                `Рекомендую специалиста: вопрос по теме «${revCat}» решён уверенно и без лишней волокиты.`,
              ]
            : [
                `Спокойная консультация по категории «${revCat}», разъяснили порядок обращения и сроки.`,
                `Получили понятный разбор ситуации по теме «${revCat}» и проект обращения.`,
              ];
        insertReview.run(
          `rev-${def.lawyerId}-${idx + 1}`,
          revAuthor.id,
          `${revAuthor.firstName} ${revAuthor.lastName}`,
          def.lawyerId,
          def.companyId,
          ratingVal,
          textPool[idx % textPool.length],
          revCat,
          createdIso
        );
      });
    }

    // Company-level direct reviews (so companies reflect both direct and staff reviews)
    insertReview.run('rev-comp-adal-1', 'seed-rev-5', 'Кайрат Молдабеков', null, 'comp-adal-zan', 5, 'Сильная коллегия в Астане, слаженная работа адвокатов по трудовому спору.', 'Трудовое право', '2026-09-14T10:00:00.000Z');
    insertReview.run('rev-comp-adal-2', 'seed-rev-6', 'Асем Жаксылыкова', null, 'comp-adal-zan', 5, 'Оперативно подготовили документы и представили интересы в суде.', 'Гражданское право', '2026-10-03T12:00:00.000Z');
    insertReview.run('rev-comp-shym-1', 'seed-rev-1', 'Асхат Сериков', null, 'comp-shymkent-fenix', 5, 'Надёжная команда юристов в Шымкенте, оперативно подготовили иск в суд.', 'Семейное право', '2026-08-22T11:00:00.000Z');
    insertReview.run('rev-comp-shym-2', 'seed-rev-2', 'Динара Касымова', null, 'comp-shymkent-fenix', 4, 'Хорошее сопровождение по наследственному спору.', 'Гражданское право', '2026-09-18T14:20:00.000Z');

    // Private LawyerCase records (only visible to owner, anonymized wins used for recommendation)
    insertLawyerCase.run('lcase-1', 'law-1', 'Восстановление на работе ТОО', 'Признание приказа о расторжении трудового договора незаконным по ст. 52 ТК РК', 'WON', '2025-11-10', 'Трудовое право', '2025-11-12T10:00:00.000Z');
    insertLawyerCase.run('lcase-2', 'law-1', 'Невыплата заработной платы', 'Взыскание задолженности и пени через суд Астаны', 'WON', '2026-01-22', 'Трудовое право', '2026-01-23T10:00:00.000Z');
    insertLawyerCase.run('lcase-3', 'law-2', 'Раздел имущества и алименты', 'Мировое соглашение и защита прав несовершеннолетнего', 'SETTLED', '2026-02-14', 'Семейное право', '2026-02-15T10:00:00.000Z');
    insertLawyerCase.run('lcase-4', 'law-2', 'Возврат некачественного товара', 'Полное возмещение стоимости по Закону о защите прав потребителей РК', 'WON', '2026-03-01', 'Защита прав потребителей', '2026-03-02T10:00:00.000Z');
    insertLawyerCase.run('lcase-5', 'law-3', 'Обжалование постановления по ст. 610 КоАП РК', 'Прекращение дела за отсутствием состава правонарушения', 'WON', '2026-01-18', 'ДТП и КоАП РК', '2026-01-19T10:00:00.000Z');
    insertLawyerCase.run('lcase-6', 'law-4', 'Признание предписания незаконным (АППК РК)', 'Иск удовлетворён в Специализированном межрайонном административном суде', 'WON', '2026-02-05', 'Административные споры', '2026-02-06T10:00:00.000Z');
    insertLawyerCase.run('lcase-7', 'law-5', 'Признание права собственности по ДДУ', 'Успешное решение в интересах дольщика', 'WON', '2026-03-10', 'Жилищное право', '2026-03-11T10:00:00.000Z');
    insertLawyerCase.run('lcase-8', 'law-6', 'Коллективный трудовой спор', 'Выплата задолженности работникам в Караганде', 'WON', '2026-02-20', 'Трудовое право', '2026-02-21T10:00:00.000Z');
    insertLawyerCase.run('lcase-9', 'law-7', 'Снятие ареста ЧСИ со счёта', 'Сохранение прожиточного минимума должника', 'WON', '2026-02-25', 'Исполнительное производство', '2026-02-26T10:00:00.000Z');
    insertLawyerCase.run('lcase-10', 'law-8', 'Споры по маркетплейсам', 'Возврат оплаты за технику ненадлежащего качества', 'WON', '2026-03-04', 'Защита прав потребителей', '2026-03-05T10:00:00.000Z');
    insertLawyerCase.run('lcase-11', 'law-9', 'Досудебная претензия по задержке зарплаты', 'Мирное урегулирование задолженности работодателем в Караганде', 'SETTLED', '2026-09-12', 'Трудовое право', '2026-09-14T10:00:00.000Z');

    // Vacancies / Service Offers
    insertVacancy.run('vac-1', 'seed-comp-admin-1', 'law-1', 'comp-adal-zan', 'Представительство в суде по трудовым спорам (ст. 159–161 ТК РК)', seedVacanciesKk[0].titleKk, 'Полный анализ трудового договора, досудебная претензия и ведение дела в суде до исполнения решения.', seedVacanciesKk[0].descKk, 'Трудовое право', seedVacanciesKk[0].categoryKk, 'Астана', seedVacanciesKk[0].cityKk, 'от 80 000 ₸', '2025-05-10T10:00:00.000Z');
    insertVacancy.run('vac-2', 'seed-law-2', 'law-2', 'comp-adal-zan', 'Семейный адвокат: алименты, развод, определение места жительства ребёнка', seedVacanciesKk[1].titleKk, 'Деликатное сопровождение семейных споров, составление исковых заявлений и соглашений.', seedVacanciesKk[1].descKk, 'Семейное право', seedVacanciesKk[1].categoryKk, 'Астана', seedVacanciesKk[1].cityKk, 'от 60 000 ₸', '2025-05-12T10:00:00.000Z');
    insertVacancy.run('vac-3', 'seed-law-3', 'law-3', 'comp-almaty-pravo', 'Защита по делам о ДТП и обжалование штрафов КоАП РК', seedVacanciesKk[2].titleKk, 'Срочный выезд, оценка материалов дела, обжалование постановлений в административном суде.', seedVacanciesKk[2].descKk, 'ДТП и КоАП РК', seedVacanciesKk[2].categoryKk, 'Алматы', seedVacanciesKk[2].cityKk, 'от 50 000 ₸', '2025-05-15T10:00:00.000Z');
    insertVacancy.run('vac-4', 'seed-law-5', 'law-5', 'comp-shymkent-fenix', 'Юридическая проверка недвижимости и споры с застройщиками', seedVacanciesKk[3].titleKk, 'Правовой аудит договоров, взыскание неустойки за просрочку сдачи жилья.', seedVacanciesKk[3].descKk, 'Жилищное право', seedVacanciesKk[3].categoryKk, 'Шымкент', seedVacanciesKk[3].cityKk, 'от 45 000 ₸', '2025-05-18T10:00:00.000Z');
    insertVacancy.run('vac-5', 'seed-law-6', 'law-6', 'comp-karaganda-lex', 'Защита прав работников промышленных предприятий', seedVacanciesKk[4].titleKk, 'Взыскание зарплаты, отпускных, возмещение вреда здоровью.', seedVacanciesKk[4].descKk, 'Трудовое право', seedVacanciesKk[4].categoryKk, 'Караганда', seedVacanciesKk[4].cityKk, 'от 55 000 ₸', '2025-05-20T10:00:00.000Z');
    insertVacancy.run('vac-6', 'seed-law-7', 'law-7', 'comp-aktobe-qorgau', 'Реструктуризация долгов и защита от незаконных действий ЧСИ', seedVacanciesKk[5].titleKk, 'Снятие ареста с зарплатных карт и сопровождение банкротства.', seedVacanciesKk[5].descKk, 'Долги и кредиты', seedVacanciesKk[5].categoryKk, 'Актобе', seedVacanciesKk[5].cityKk, 'от 40 000 ₸', '2025-05-22T10:00:00.000Z');

    // Recalculate smoothed ratings for every seeded company using company + staff lawyer reviews
    for (const cid of seededCompanyIds) {
      const compAgg = db
        .prepare(
          `SELECT COALESCE(SUM(r.rating), 0) as sum_r, COUNT(*) as cnt
           FROM reviews r
           WHERE (r.moderation_status IS NULL OR r.moderation_status = 'APPROVED')
             AND (
               r.company_id = ?
               OR r.lawyer_id IN (SELECT id FROM lawyer_profiles WHERE company_id = ? AND status = 'APPROVED')
             )`
        )
        .get(cid, cid) as {sum_r: number; cnt: number};
      const compRating = compAgg.cnt > 0 ? computeSmoothedRating(compAgg.sum_r, compAgg.cnt) : 0;
      db.prepare(`UPDATE companies SET rating_avg = ?, reviews_count = ? WHERE id = ?`).run(
        compRating,
        compAgg.cnt,
        cid
      );
    }

    db.prepare(`INSERT OR REPLACE INTO system_settings (key, value) VALUES ('v7_directory_seed_version', 'v7.1')`).run();
  };

  syncRealisticDirectorySeed();

  // Seed initial analytics rows for realistic non-empty dashboard charts
  const analyticsCount = (db.prepare('SELECT COUNT(*) as cnt FROM bot_analytics_logs').get() as {cnt: number}).cnt;
  if (analyticsCount === 0) {
    const insertAnalytics = db.prepare(
      'INSERT INTO bot_analytics_logs (id, language, category, mode, converted_to_doc, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const seedAnalytics: Array<[string, string, string, number, number]> = [
      ['ru', 'Трудовое право', 'DEFEND', 1, 6],
      ['ru', 'Семейное право', 'DEFEND', 1, 5],
      ['kk', 'Конституционные права', 'LEARN', 0, 4],
      ['ru', 'Защита прав потребителей', 'DEFEND', 1, 4],
      ['kk', 'Трудовое право', 'DEFEND', 1, 3],
      ['ru', 'Задержание и полиция', 'LEARN', 0, 2],
      ['ru', 'Административные споры', 'LAWYER_SEARCH', 0, 1],
      ['kk', 'Права ребёнка', 'LEARN', 0, 0],
    ];
    for (const row of seedAnalytics) {
      const ts = new Date(Date.now() - row[4] * 24 * 60 * 60 * 1000).toISOString();
      insertAnalytics.run(crypto.randomUUID(), row[0], row[1], row[2], row[3], ts);
    }
  }
}

seedInitialData();
