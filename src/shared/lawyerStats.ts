export const PROJECT_LAUNCH_DATE = '2025-01-15T00:00:00.000Z';
export const RATING_PRIOR_WEIGHT = 5;
export const RATING_PRIOR_MEAN = 4.0;
export const MIN_REVIEWS_FOR_PUBLIC_RATING = 3;
export const MIN_CASES_FOR_WIN_RATE = 20;

export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pluralYearsRu(years: number): string {
  const abs = Math.abs(years) % 100;
  const mod10 = abs % 10;
  if (abs >= 11 && abs <= 14) return 'лет';
  if (mod10 === 1) return 'год';
  if (mod10 >= 2 && mod10 <= 4) return 'года';
  return 'лет';
}

export function computeExperienceYears(
  careerStartYear: number,
  currentYear: number = new Date().getFullYear()
): number {
  return Math.max(0, currentYear - careerStartYear);
}

export function computeSmoothedRating(
  ratingSum: number,
  reviewsCount: number,
  priorWeight: number = RATING_PRIOR_WEIGHT,
  priorMean: number = RATING_PRIOR_MEAN
): number {
  if (reviewsCount <= 0) return 0;
  const smoothed = (priorWeight * priorMean + ratingSum) / (priorWeight + reviewsCount);
  const rounded = Math.round(smoothed * 10) / 10;
  return Math.min(4.9, rounded);
}

export function isNewOnPlatform(reviewsCount: number): boolean {
  return reviewsCount < MIN_REVIEWS_FOR_PUBLIC_RATING;
}

export function formatCasesBand(casesClosed: number): string {
  if (casesClosed >= 200) return `${Math.floor(casesClosed / 100) * 100}+`;
  if (casesClosed >= 50) return `${Math.floor(casesClosed / 50) * 50}+`;
  if (casesClosed >= 10) return `${Math.floor(casesClosed / 10) * 10}+`;
  return String(Math.max(0, casesClosed));
}

export function computeWinRatePercent(casesClosed: number, casesWon: number): number | null {
  if (casesClosed < MIN_CASES_FOR_WIN_RATE || casesClosed <= 0) {
    return null;
  }
  return Math.round((casesWon / casesClosed) * 100);
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    const op = digits.slice(1, 4);
    const tail = digits.slice(9, 11);
    return `+7 ${op} ••• •• ${tail}`;
  }
  if (digits.length >= 6) {
    return `+7 ${digits.slice(-9, -6)} ••• •• ${digits.slice(-2)}`;
  }
  return '+7 ••• ••• •• ••';
}

export function buildLawyerBioRu(params: {
  experienceYears: number;
  specializations: string[];
  casesClosed: number;
}): string {
  const band = formatCasesBand(params.casesClosed);
  const yrLabel = pluralYearsRu(params.experienceYears);
  return `Адвокат, стаж ${params.experienceYears} ${yrLabel}. Работает по делам: ${params.specializations.join(', ')}. Завершено дел: ${band}.`;
}

export function buildLawyerBioKk(params: {
  experienceYears: number;
  specializationsKk: string[];
  casesClosed: number;
}): string {
  const band = formatCasesBand(params.casesClosed);
  return `Адвокат, өтілі ${params.experienceYears} жыл. Істер бағыты: ${params.specializationsKk.join(', ')}. Аяқталған істер: ${band}.`;
}

export interface GeneratedLawyerStats {
  birthYear: number;
  careerStartYear: number;
  licenseIssuedYear: number;
  experienceYears: number;
  casesClosed: number;
  casesWon: number;
  casesLost: number;
  casesSettled: number;
  casesActive: number;
  specializations: string[];
  specializationsKk: string[];
  reviewsCount: number;
  ratingRaw: number;
  displayRating: number;
  bio: string;
  bioKk: string;
}

export interface GenerateLawyerStatsOptions {
  birthYear?: number;
  careerOffset?: number;
  specializations: string[];
  specializationsKk: string[];
  reviewsCount?: number;
  currentYear?: number;
}

export function generateLawyerStats(
  seededRandom: () => number,
  options: GenerateLawyerStatsOptions
): GeneratedLawyerStats {
  const currentYear = options.currentYear ?? new Date().getFullYear();
  const minBirthYear = Math.max(1960, currentYear - 66);
  const maxBirthYear = Math.min(2000, currentYear - 25);

  const birthYear =
    options.birthYear !== undefined
      ? Math.max(1960, Math.min(2000, options.birthYear))
      : minBirthYear + Math.floor(seededRandom() * (maxBirthYear - minBirthYear + 1));

  const rawOffset = options.careerOffset ?? 23 + Math.floor(seededRandom() * 5);
  const clampedOffset = Math.max(23, Math.min(27, rawOffset));
  const maxCareerStartYear = currentYear - 1;
  const careerStartYear = Math.min(maxCareerStartYear, birthYear + clampedOffset);
  const experienceYears = computeExperienceYears(careerStartYear, currentYear);

  const yearsAfterStart = Math.max(1, Math.min(3, experienceYears));
  const licenseOffset = 1 + Math.floor(seededRandom() * yearsAfterStart);
  const licenseIssuedYear = Math.min(currentYear, careerStartYear + licenseOffset);

  const annualLoad = 8 + seededRandom() * 12; // 8–20 cases/year
  const casesClosed = Math.max(6, Math.round(experienceYears * annualLoad * 0.9));

  const winRate = 0.55 + seededRandom() * 0.30; // 55–85%
  let casesWon = Math.round(casesClosed * winRate);
  // Keep within [0.55, 0.85] even for small case counts
  const minWon = Math.ceil(casesClosed * 0.55);
  const maxWon = Math.floor(casesClosed * 0.85);
  if (minWon <= maxWon) {
    casesWon = Math.max(minWon, Math.min(maxWon, casesWon));
  }

  let casesLost = Math.round(casesClosed * (1 - winRate) * 0.6);
  if (casesWon + casesLost > casesClosed) {
    casesLost = Math.max(0, casesClosed - casesWon);
  }
  const casesSettled = casesClosed - casesWon - casesLost;
  const casesActive = 2 + Math.floor(seededRandom() * 14); // 2..15

  const specs = options.specializations.slice(0, 4);
  const specsKk = options.specializationsKk.slice(0, 4);

  const reviewsCount = options.reviewsCount ?? 3 + Math.floor(seededRandom() * 36); // 3..38
  const ratingRaw = Math.round((4.3 + seededRandom() * 0.6) * 10) / 10;
  const displayRating = computeSmoothedRating(ratingRaw * reviewsCount, reviewsCount);

  return {
    birthYear,
    careerStartYear,
    licenseIssuedYear,
    experienceYears,
    casesClosed,
    casesWon,
    casesLost,
    casesSettled,
    casesActive,
    specializations: specs,
    specializationsKk: specsKk,
    reviewsCount,
    ratingRaw,
    displayRating,
    bio: buildLawyerBioRu({experienceYears, specializations: specs, casesClosed}),
    bioKk: buildLawyerBioKk({experienceYears, specializationsKk: specsKk, casesClosed}),
  };
}

export interface ValidatableLawyer {
  birthYear: number;
  careerStartYear: number;
  licenseIssuedYear: number;
  experienceYears: number;
  casesClosed: number;
  casesWon: number;
  casesLost: number;
  casesSettled: number;
  casesActive: number;
  specializations: string[];
  bio: string;
  reviewsCount: number;
  ratingAvg: number;
  registeredAt?: string;
  caseDates?: string[];
}

export function validateLawyer(
  lawyer: ValidatableLawyer,
  currentYear: number = new Date().getFullYear(),
  nowIso: string = new Date().toISOString()
): true {
  if (lawyer.birthYear < 1960 || lawyer.birthYear > 2000) {
    throw new Error(`Invalid birthYear (${lawyer.birthYear}): must be between 1960 and 2000`);
  }

  const age = currentYear - lawyer.birthYear;
  if (age < 25 || age > 66) {
    throw new Error(`Invalid lawyer age (${age}): must be between 25 and 66`);
  }

  const expectedExp = computeExperienceYears(lawyer.careerStartYear, currentYear);
  if (lawyer.experienceYears !== expectedExp) {
    throw new Error(
      `experienceYears (${lawyer.experienceYears}) does not match currentYear - careerStartYear (${expectedExp})`
    );
  }
  if (lawyer.experienceYears < 1 || lawyer.experienceYears > age - 22) {
    throw new Error(
      `Unrealistic experienceYears (${lawyer.experienceYears}) for age ${age} (must be <= age - 22)`
    );
  }
  if (lawyer.careerStartYear < lawyer.birthYear + 22) {
    throw new Error(`careerStartYear (${lawyer.careerStartYear}) too early for birthYear ${lawyer.birthYear}`);
  }
  if (lawyer.licenseIssuedYear < lawyer.careerStartYear + 1 || lawyer.licenseIssuedYear > currentYear) {
    throw new Error(
      `Invalid licenseIssuedYear (${lawyer.licenseIssuedYear}) for careerStartYear ${lawyer.careerStartYear}`
    );
  }

  const minExpectedClosed = Math.max(1, Math.floor(lawyer.experienceYears * 8 * 0.9) - 1);
  const maxExpectedClosed = Math.ceil(lawyer.experienceYears * 20 * 0.9) + 2;
  if (lawyer.casesClosed < minExpectedClosed || lawyer.casesClosed > maxExpectedClosed) {
    throw new Error(
      `Unrealistic casesClosed (${lawyer.casesClosed}) for ${lawyer.experienceYears} years experience (expected ${minExpectedClosed}..${maxExpectedClosed})`
    );
  }

  if (lawyer.casesWon + lawyer.casesLost + lawyer.casesSettled !== lawyer.casesClosed) {
    throw new Error(
      `Case outcome mismatch: won(${lawyer.casesWon}) + lost(${lawyer.casesLost}) + settled(${lawyer.casesSettled}) != closed(${lawyer.casesClosed})`
    );
  }

  const winShare = lawyer.casesWon / lawyer.casesClosed;
  const tol = 1 / lawyer.casesClosed;
  if (winShare < 0.55 - tol || winShare > 0.85 + tol) {
    throw new Error(`Unrealistic winShare (${(winShare * 100).toFixed(1)}%) for casesWon=${lawyer.casesWon}`);
  }

  if (lawyer.casesActive < 2 || lawyer.casesActive > 15) {
    throw new Error(`Invalid casesActive (${lawyer.casesActive}): must be 2..15`);
  }

  if (lawyer.specializations.length < 2 || lawyer.specializations.length > 4) {
    throw new Error(`Lawyer specializations must have 2–4 items (got ${lawyer.specializations.length})`);
  }

  if (!lawyer.bio.includes(String(lawyer.experienceYears))) {
    throw new Error(`Lawyer bio does not match computed experienceYears (${lawyer.experienceYears})`);
  }

  if (lawyer.ratingAvg >= 5.0) {
    throw new Error(`Smoothed display rating (${lawyer.ratingAvg}) must not equal 5.0`);
  }

  const nowMs = new Date(nowIso).getTime();
  const launchMs = new Date(PROJECT_LAUNCH_DATE).getTime();

  if (lawyer.registeredAt) {
    const regMs = new Date(lawyer.registeredAt).getTime();
    if (Number.isNaN(regMs) || regMs < launchMs || regMs > nowMs + 60_000) {
      throw new Error(`Invalid registeredAt (${lawyer.registeredAt}): must be >= project launch and not in future`);
    }
  }

  if (lawyer.caseDates) {
    for (const d of lawyer.caseDates) {
      const dMs = new Date(d).getTime();
      if (Number.isNaN(dMs) || dMs > nowMs + 60_000) {
        throw new Error(`Case date (${d}) cannot be in the future`);
      }
    }
  }

  return true;
}
