import {z} from 'zod';

export function calculateAge(birthDateStr: string, now: Date = new Date()): number {
  const parsed = new Date(birthDateStr);
  if (Number.isNaN(parsed.getTime())) {
    return 0;
  }
  let age = now.getUTCFullYear() - parsed.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - parsed.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < parsed.getUTCDate())) {
    age -= 1;
  }
  return Math.max(0, age);
}

export function isMinorBirthDate(birthDateStr: string, now: Date = new Date()): boolean {
  return calculateAge(birthDateStr, now) < 18;
}

export function sanitizePlainText(input: string): string {
  return input
    .replaceAll('\u0000', '')
    .replace(/[<>]/g, (ch) => (ch === '<' ? '‹' : '›'))
    .trim();
}

export const kzPhoneRegex = /^\+7\d{10}$/;

export const strongPasswordSchema = z
  .string()
  .min(8, 'Пароль должен содержать минимум 8 символов')
  .max(128)
  .regex(/[A-Za-zА-Яа-яЁё]/, 'Пароль должен содержать буквы')
  .regex(/\d/, 'Пароль должен содержать хотя бы одну цифру');

export const citizenRegisterSchema = z.object({
  accountType: z.literal('USER'),
  firstName: z.string().min(2).max(60),
  lastName: z.string().min(2).max(60),
  middleName: z.string().max(60).optional().default(''),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Неверный формат даты рождения'),
  phone: z.string().regex(kzPhoneRegex, 'Формат телефона: +77001234567'),
  email: z.string().email('Неверный формат электронной почты').max(120),
  password: strongPasswordSchema,
  consentAccepted: z.literal(true),
  language: z.enum(['ru', 'kk']).optional().default('ru'),
});

export const lawyerRegisterSchema = z.object({
  accountType: z.enum(['PRIVATE_LAWYER', 'COMPANY_EMPLOYEE', 'LAW_COMPANY']),
  firstName: z.string().min(2).max(60),
  lastName: z.string().min(2).max(60),
  middleName: z.string().max(60).optional().default(''),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Неверный формат даты рождения'),
  phone: z.string().regex(kzPhoneRegex, 'Формат телефона: +77001234567'),
  email: z.string().email('Неверный формат электронной почты').max(120),
  password: strongPasswordSchema,
  experienceYears: z.coerce.number().int().min(0).max(70),
  city: z.string().min(2).max(60),
  specialization: z.array(z.string().min(2).max(80)).min(1).max(10),
  licenseNumber: z.string().max(80).optional().default(''),
  bio: z.string().max(1200).optional().default(''),
  companyName: z.string().max(140).optional().default(''),
  companyBin: z.string().max(12).optional().default(''),
  companyLawyersCount: z.coerce.number().int().min(1).max(500).optional().default(1),
  consentAccepted: z.literal(true),
  language: z.enum(['ru', 'kk']).optional().default('ru'),
});

export const loginSchema = z.object({
  identifier: z.string().min(3).max(120),
  password: z.string().min(1).max(128),
});

export const reviewCreateSchema = z.object({
  lawyerId: z.string().optional().nullable(),
  companyId: z.string().optional().nullable(),
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().min(8).max(1000),
  caseCategory: z.string().min(2).max(80),
});

export const vacancyCreateSchema = z.object({
  title: z.string().min(4).max(140),
  description: z.string().min(12).max(2000),
  category: z.string().min(2).max(80),
  city: z.string().min(2).max(60),
  priceLabel: z.string().min(2).max(80),
});

export const lawyerCaseCreateSchema = z.object({
  title: z.string().min(3).max(140),
  summary: z.string().min(8).max(1500),
  result: z.enum(['WON', 'LOST', 'SETTLED']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  category: z.string().min(2).max(80),
});

export const documentDraftSchema = z.object({
  type: z.string().min(2).max(100),
  recipient: z.string().min(2).max(300),
  sender: z.string().min(2).max(300),
  title: z.string().min(2).max(200),
  facts: z.string().min(10).max(6000),
  legalBasis: z.string().min(2).max(3000),
  request: z.string().min(5).max(3000),
  attachments: z.string().max(1500).optional().default(''),
  isParentAppeal: z.boolean().optional().default(false),
});

export const botResponseSchema = z.object({
  offTopic: z.boolean(),
  offTopicMessage: z.string().optional(),
  clarification: z.string().min(1),
  laws: z
    .array(
      z.object({
        act: z.string().min(1),
        article: z.string().min(1),
        summary: z.string().min(1),
        url: z.string().optional(),
        verifiedAt: z.string().optional(),
      })
    )
    .default([]),
  solution: z.string().min(1),
  checklist: z.array(z.string()).optional().default([]),
  riskNotes: z.string().optional(),
  askLawyerType: z.boolean().optional(),
  recommendedCategory: z.string().optional(),
  documentDraft: documentDraftSchema.nullable().optional(),
});
