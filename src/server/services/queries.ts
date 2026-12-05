import {db} from '../db.ts';
import {calculateAge, isMinorBirthDate} from '../../shared/validation.ts';
import {
  computeExperienceYears,
  computeSmoothedRating,
  computeWinRatePercent,
  formatCasesBand,
  isNewOnPlatform,
  maskPhone,
} from '../../shared/lawyerStats.ts';
import type {
  CompanyCardData,
  CompanyPublic,
  Language,
  LawyerCardData,
  LawyerProfilePublic,
  ReviewData,
  UserPublic,
  UserRole,
  VacancyData,
  VerificationStatus,
} from '../../shared/types.ts';

interface UserRow {
  id: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  middle_name: string;
  birth_date: string;
  phone: string;
  email: string;
  phone_verified: number;
  email_verified: number;
  language: Language;
  created_at: string;
}

interface CompanyRow {
  id: string;
  name: string;
  name_kk?: string;
  bin: string;
  city: string;
  city_kk?: string;
  description: string;
  description_kk?: string;
  public_phone: string;
  status: VerificationStatus;
  rejection_reason: string | null;
  rating_avg: number;
  reviews_count: number;
  admin_user_id: string;
  is_demo?: number;
  created_at: string;
}

interface LawyerRow {
  id: string;
  user_id: string;
  birth_year?: number;
  career_start_year?: number;
  license_issued_year?: number;
  experience_years: number;
  specialization_json: string;
  specialization_kk_json?: string;
  city: string;
  city_kk?: string;
  bio: string;
  bio_kk?: string;
  license_number: string;
  company_id: string | null;
  status: VerificationStatus;
  rejection_reason: string | null;
  rating_avg: number;
  rating_raw?: number;
  reviews_count: number;
  cases_closed?: number;
  cases_won?: number;
  cases_lost?: number;
  cases_settled?: number;
  cases_active?: number;
  public_phone: string;
  is_demo?: number;
  created_at: string;
}

export function hasActiveSubscriptionForUser(userId: string): boolean {
  const now = new Date().toISOString();
  const row = db
    .prepare(
      `SELECT id FROM subscriptions WHERE owner_user_id = ? AND status = 'ACTIVE' AND ends_at > ? LIMIT 1`
    )
    .get(userId, now) as {id: string} | undefined;
  return Boolean(row);
}

export function mapCompanyRow(
  row: CompanyRow,
  options: {exposePhone?: boolean} = {}
): CompanyPublic {
  const lawyersCountRow = db
    .prepare(`SELECT COUNT(*) as cnt FROM lawyer_profiles WHERE company_id = ? AND status = 'APPROVED'`)
    .get(row.id) as {cnt: number};

  return {
    id: row.id,
    name: row.name,
    nameKk: row.name_kk || row.name,
    bin: row.bin,
    city: row.city,
    cityKk: row.city_kk || row.city,
    description: row.description,
    descriptionKk: row.description_kk || row.description,
    publicPhone: options.exposePhone ? row.public_phone : '',
    maskedPhone: maskPhone(row.public_phone),
    status: row.status,
    rejectionReason: row.rejection_reason,
    ratingAvg: Number(row.rating_avg.toFixed(1)),
    reviewsCount: row.reviews_count,
    lawyersCount: lawyersCountRow.cnt,
    adminUserId: row.admin_user_id,
    isDemo: row.is_demo !== undefined ? row.is_demo === 1 : true,
    hasActiveSubscription: hasActiveSubscriptionForUser(row.admin_user_id),
  };
}

export function mapLawyerRow(
  row: LawyerRow,
  options: {exposePhone?: boolean} = {}
): LawyerProfilePublic {
  let specs: string[] = [];
  try {
    specs = JSON.parse(row.specialization_json);
  } catch {
    specs = [];
  }
  let specsKk: string[] = [];
  try {
    specsKk = row.specialization_kk_json ? JSON.parse(row.specialization_kk_json) : [];
  } catch {
    specsKk = [];
  }
  let companyName: string | null = null;
  let companyNameKk: string | null = null;
  let companySub = false;
  if (row.company_id) {
    const comp = db
      .prepare('SELECT name, name_kk, admin_user_id FROM companies WHERE id = ?')
      .get(row.company_id) as {name: string; name_kk?: string; admin_user_id: string} | undefined;
    if (comp) {
      companyName = comp.name;
      companyNameKk = comp.name_kk || comp.name;
      companySub = hasActiveSubscriptionForUser(comp.admin_user_id);
    }
  }
  const ownSub = hasActiveSubscriptionForUser(row.user_id);

  const currentYear = new Date().getFullYear();
  const birthYear = row.birth_year ?? 1985;
  const careerStartYear = row.career_start_year ?? Math.max(birthYear + 22, currentYear - (row.experience_years || 0));
  const experienceYears = row.career_start_year ? computeExperienceYears(row.career_start_year, currentYear) : row.experience_years;
  const licenseIssuedYear = row.license_issued_year ?? Math.min(currentYear, careerStartYear + 1);
  const casesClosed = row.cases_closed ?? 0;
  const casesWon = row.cases_won ?? 0;
  const casesActive = row.cases_active ?? 2;

  return {
    id: row.id,
    userId: row.user_id,
    birthYear,
    careerStartYear,
    licenseIssuedYear,
    experienceYears,
    specialization: specs,
    specializationKk: specsKk.length > 0 ? specsKk : specs,
    city: row.city,
    cityKk: row.city_kk || row.city,
    bio: row.bio,
    bioKk: row.bio_kk || row.bio,
    licenseNumber: row.license_number,
    companyId: row.company_id,
    companyName,
    companyNameKk,
    status: row.status,
    rejectionReason: row.rejection_reason,
    ratingAvg: Number(row.rating_avg.toFixed(1)),
    ratingRaw: Number((row.rating_raw ?? row.rating_avg).toFixed(1)),
    reviewsCount: row.reviews_count,
    isNewOnPlatform: isNewOnPlatform(row.reviews_count),
    casesClosed,
    casesClosedBand: formatCasesBand(casesClosed),
    winRatePercent: computeWinRatePercent(casesClosed, casesWon),
    casesActive,
    publicPhone: options.exposePhone ? row.public_phone : '',
    maskedPhone: maskPhone(row.public_phone),
    isDemo: row.is_demo !== undefined ? row.is_demo === 1 : true,
    hasActiveSubscription: ownSub || companySub,
  };
}

export function getPublicUserById(userId: string): UserPublic | null {
  const row = db
    .prepare(
      `SELECT id, role, first_name, last_name, middle_name, birth_date, phone, email, phone_verified, email_verified, language, created_at
       FROM users WHERE id = ?`
    )
    .get(userId) as UserRow | undefined;

  if (!row) return null;

  const lawyerRow = db
    .prepare('SELECT * FROM lawyer_profiles WHERE user_id = ?')
    .get(userId) as LawyerRow | undefined;

  const companyRow = db
    .prepare('SELECT * FROM companies WHERE admin_user_id = ?')
    .get(userId) as CompanyRow | undefined;

  return {
    id: row.id,
    role: row.role,
    firstName: row.first_name,
    lastName: row.last_name,
    middleName: row.middle_name,
    birthDate: row.birth_date,
    age: calculateAge(row.birth_date),
    isMinor: isMinorBirthDate(row.birth_date),
    phone: row.phone,
    email: row.email,
    phoneVerified: row.phone_verified === 1,
    emailVerified: row.email_verified === 1,
    language: row.language || 'ru',
    createdAt: row.created_at,
    lawyerProfile: lawyerRow ? mapLawyerRow(lawyerRow, {exposePhone: true}) : null,
    company: companyRow ? mapCompanyRow(companyRow, {exposePhone: true}) : null,
  };
}

export function getReviewsForTarget(target: {lawyerId?: string; companyId?: string}): ReviewData[] {
  const rows = target.lawyerId
    ? (db
        .prepare(
          `SELECT * FROM reviews
           WHERE lawyer_id = ? AND (moderation_status IS NULL OR moderation_status = 'APPROVED')
           ORDER BY created_at DESC`
        )
        .all(target.lawyerId) as unknown as Array<{
        id: string;
        author_id: string;
        author_name: string;
        lawyer_id: string | null;
        company_id: string | null;
        rating: number;
        text: string;
        case_category: string;
        moderation_status?: 'APPROVED' | 'HIDDEN';
        created_at: string;
      }>)
    : (db
        .prepare(
          `SELECT * FROM reviews
           WHERE company_id = ? AND (moderation_status IS NULL OR moderation_status = 'APPROVED')
           ORDER BY created_at DESC`
        )
        .all(target.companyId!) as unknown as Array<{
        id: string;
        author_id: string;
        author_name: string;
        lawyer_id: string | null;
        company_id: string | null;
        rating: number;
        text: string;
        case_category: string;
        moderation_status?: 'APPROVED' | 'HIDDEN';
        created_at: string;
      }>);

  return rows.map((r) => ({
    id: r.id,
    authorId: r.author_id,
    authorName: r.author_name,
    lawyerId: r.lawyer_id,
    companyId: r.company_id,
    rating: r.rating,
    text: r.text,
    caseCategory: r.case_category,
    createdAt: r.created_at,
  }));
}

export function getVacanciesForTarget(target: {lawyerId?: string; companyId?: string}): VacancyData[] {
  type VacancyRow = {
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
  };

  const rows = target.lawyerId
    ? (db
        .prepare('SELECT * FROM vacancies WHERE lawyer_id = ? AND active = 1 ORDER BY created_at DESC')
        .all(target.lawyerId) as VacancyRow[])
    : (db
        .prepare('SELECT * FROM vacancies WHERE company_id = ? AND active = 1 ORDER BY created_at DESC')
        .all(target.companyId!) as VacancyRow[]);

  return rows.map((v) => ({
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
}

export function getApprovedLawyerCards(options: {exposePhone?: boolean} = {}): LawyerCardData[] {
  const rows = db
    .prepare(
      `SELECT lp.*, u.first_name, u.last_name, u.middle_name, u.birth_date
       FROM lawyer_profiles lp
       JOIN users u ON u.id = lp.user_id
       WHERE lp.status = 'APPROVED'
       ORDER BY lp.rating_avg DESC, lp.reviews_count DESC`
    )
    .all() as unknown as Array<
    LawyerRow & {
      first_name: string;
      last_name: string;
      middle_name: string;
      birth_date: string;
    }
  >;

  const wonCountsRows = db
    .prepare(`SELECT lawyer_id, COUNT(*) as cnt FROM lawyer_cases WHERE result = 'WON' GROUP BY lawyer_id`)
    .all() as unknown as Array<{lawyer_id: string; cnt: number}>;
  const wonCountMap = new Map(wonCountsRows.map((w) => [w.lawyer_id, w.cnt]));

  return rows.map((row) => {
    const profile = mapLawyerRow(row, options);
    const fullName = [row.last_name, row.first_name, row.middle_name].filter(Boolean).join(' ');
    const birthYear = row.birth_year ?? (new Date(row.birth_date).getUTCFullYear() || 1985);
    return {
      ...profile,
      fullName,
      birthYear,
      wonCasesCount: wonCountMap.get(row.id) || 0,
      reviews: getReviewsForTarget({lawyerId: row.id}),
      vacancies: getVacanciesForTarget({lawyerId: row.id}),
    };
  });
}

export function getApprovedCompanyCards(options: {exposePhone?: boolean} = {}): CompanyCardData[] {
  const rows = db
    .prepare(`SELECT * FROM companies WHERE status = 'APPROVED' ORDER BY rating_avg DESC, reviews_count DESC`)
    .all() as unknown as CompanyRow[];

  return rows
    .map((row) => ({
      ...mapCompanyRow(row, options),
      reviews: getReviewsForTarget({companyId: row.id}),
      vacancies: getVacanciesForTarget({companyId: row.id}),
    }))
    .filter((c) => c.lawyersCount > 0);
}

export function recalculateRatings(target: {lawyerId?: string | null; companyId?: string | null}): void {
  const companyIdsToUpdate = new Set<string>();
  if (target.companyId) {
    companyIdsToUpdate.add(target.companyId);
  }

  if (target.lawyerId) {
    const agg = db
      .prepare(
        `SELECT COALESCE(SUM(rating), 0) as sum_r, COUNT(*) as cnt
         FROM reviews
         WHERE lawyer_id = ? AND (moderation_status IS NULL OR moderation_status = 'APPROVED')`
      )
      .get(target.lawyerId) as {sum_r: number; cnt: number};

    const ratingRaw = agg.cnt > 0 ? Math.round((agg.sum_r / agg.cnt) * 10) / 10 : 0;
    const smoothed = computeSmoothedRating(agg.sum_r, agg.cnt);

    db.prepare(`UPDATE lawyer_profiles SET rating_avg = ?, rating_raw = ?, reviews_count = ? WHERE id = ?`).run(
      smoothed,
      ratingRaw,
      agg.cnt,
      target.lawyerId
    );

    const lp = db
      .prepare('SELECT company_id FROM lawyer_profiles WHERE id = ?')
      .get(target.lawyerId) as {company_id: string | null} | undefined;
    if (lp?.company_id) {
      companyIdsToUpdate.add(lp.company_id);
    }
  }

  for (const companyId of companyIdsToUpdate) {
    const agg = db
      .prepare(
        `SELECT COALESCE(SUM(r.rating), 0) as sum_r, COUNT(*) as cnt
         FROM reviews r
         WHERE (r.moderation_status IS NULL OR r.moderation_status = 'APPROVED')
           AND (
             r.company_id = ?
             OR r.lawyer_id IN (SELECT id FROM lawyer_profiles WHERE company_id = ? AND status = 'APPROVED')
           )`
      )
      .get(companyId, companyId) as {sum_r: number; cnt: number};

    const smoothedCompany = agg.cnt > 0 ? computeSmoothedRating(agg.sum_r, agg.cnt) : 0;
    db.prepare(`UPDATE companies SET rating_avg = ?, reviews_count = ? WHERE id = ?`).run(
      smoothedCompany,
      agg.cnt,
      companyId
    );
  }
}
