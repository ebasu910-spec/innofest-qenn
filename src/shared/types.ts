export type Language = 'ru' | 'kk';

export type UserRole = 'USER' | 'LAWYER' | 'COMPANY_ADMIN' | 'ADMIN';

export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type ChatMode = 'LEARN' | 'DEFEND' | 'LAWYER_SEARCH';

export type CaseResult = 'WON' | 'LOST' | 'SETTLED';

export type LawyerRegistrationType = 'PRIVATE_LAWYER' | 'COMPANY_EMPLOYEE' | 'LAW_COMPANY';

export interface UserPublic {
  id: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  middleName: string;
  birthDate: string;
  age: number;
  isMinor: boolean;
  phone: string;
  email: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  language: Language;
  createdAt: string;
  lawyerProfile?: LawyerProfilePublic | null;
  company?: CompanyPublic | null;
}

export interface LawyerProfilePublic {
  id: string;
  userId: string;
  birthYear: number;
  careerStartYear: number;
  licenseIssuedYear: number;
  experienceYears: number;
  specialization: string[];
  specializationKk?: string[];
  city: string;
  cityKk?: string;
  bio: string;
  bioKk?: string;
  licenseNumber: string;
  companyId: string | null;
  companyName?: string | null;
  companyNameKk?: string | null;
  status: VerificationStatus;
  rejectionReason: string | null;
  ratingAvg: number;
  ratingRaw: number;
  reviewsCount: number;
  isNewOnPlatform: boolean;
  casesClosed: number;
  casesClosedBand: string;
  winRatePercent: number | null;
  casesActive: number;
  publicPhone: string;
  maskedPhone: string;
  isDemo: boolean;
  hasActiveSubscription: boolean;
}

export interface CompanyPublic {
  id: string;
  name: string;
  nameKk?: string;
  bin: string;
  city: string;
  cityKk?: string;
  description: string;
  descriptionKk?: string;
  publicPhone: string;
  maskedPhone: string;
  status: VerificationStatus;
  rejectionReason: string | null;
  ratingAvg: number;
  reviewsCount: number;
  lawyersCount: number;
  adminUserId: string;
  isDemo: boolean;
  hasActiveSubscription: boolean;
}

export interface ReviewData {
  id: string;
  authorId: string;
  authorName: string;
  lawyerId: string | null;
  companyId: string | null;
  rating: number;
  text: string;
  caseCategory: string;
  moderationStatus?: 'APPROVED' | 'HIDDEN';
  createdAt: string;
}

export interface LawyerCardData extends LawyerProfilePublic {
  fullName: string;
  reviews: ReviewData[];
  vacancies: VacancyData[];
  recommendationScore?: number;
  wonCasesCount?: number;
}

export interface CompanyCardData extends CompanyPublic {
  reviews: ReviewData[];
  vacancies: VacancyData[];
}

export interface VacancyData {
  id: string;
  ownerUserId: string;
  lawyerId: string | null;
  companyId: string | null;
  title: string;
  titleKk?: string;
  description: string;
  descriptionKk?: string;
  category: string;
  categoryKk?: string;
  city: string;
  cityKk?: string;
  priceLabel: string;
  active: boolean;
  createdAt: string;
}

export interface LegalLawItem {
  act: string;
  article: string;
  summary: string;
  url?: string;
  verifiedAt?: string;
}

export interface LegalDocumentDraft {
  type: string;
  recipient: string;
  sender: string;
  title: string;
  facts: string;
  legalBasis: string;
  request: string;
  attachments: string;
  isParentAppeal?: boolean;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ConversationalMessageMeta {
  kind: 'CONVERSATIONAL';
  mode?: ChatMode;
  groundingSources?: GroundingSource[];
}

export interface BotStructuredResponse {
  offTopic: boolean;
  offTopicMessage?: string;
  clarification: string;
  laws: LegalLawItem[];
  solution: string;
  checklist?: string[];
  riskNotes?: string;
  askLawyerType?: boolean;
  recommendedCategory?: string;
  documentDraft?: LegalDocumentDraft | null;
  ragSources?: Array<{id: string; title: string; act: string; url: string}>;
  groundingSources?: GroundingSource[];
}

export function isStructuredBotResponse(
  val: BotStructuredResponse | ConversationalMessageMeta | null | undefined
): val is BotStructuredResponse {
  return Boolean(val && 'clarification' in val && Array.isArray((val as BotStructuredResponse).laws));
}

export interface ChatMessageData {
  id: string;
  sessionId: string;
  sender: 'USER' | 'BOT';
  text: string;
  structured: BotStructuredResponse | ConversationalMessageMeta | null;
  createdAt: string;
}

export interface ChatSessionData {
  id: string;
  userId: string;
  mode: ChatMode;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages?: ChatMessageData[];
}

export interface CaseTimelineEvent {
  id: string;
  userCaseId: string;
  eventType: string;
  title: string;
  description: string;
  dueDate: string | null;
  createdAt: string;
}

export interface UserCaseData {
  id: string;
  userId: string;
  sessionId: string | null;
  title: string;
  category: string;
  status: string;
  summary: string;
  createdAt: string;
  documents: GeneratedDocumentData[];
  events?: CaseTimelineEvent[];
}

export interface GeneratedDocumentData {
  id: string;
  userCaseId: string;
  userId: string;
  type: string;
  title: string;
  recipient: string;
  sender: string;
  facts: string;
  legalBasis: string;
  request: string;
  attachments: string;
  createdAt: string;
}

export interface LawyerCaseData {
  id: string;
  lawyerId: string;
  title: string;
  summary: string;
  result: CaseResult;
  date: string;
  category: string;
  createdAt: string;
}

export interface SubscriptionData {
  id: string;
  ownerUserId: string;
  targetType: 'PRIVATE_LAWYER' | 'LAW_COMPANY';
  period: 'MONTHLY' | 'YEARLY';
  seatsTier: string;
  seatsLimit: number;
  priceKzt: number;
  status: 'ACTIVE' | 'EXPIRED';
  startsAt: string;
  endsAt: string;
  autoRenew: boolean;
}

export interface VerificationDocData {
  id: string;
  ownerUserId: string;
  type: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  status: VerificationStatus;
  createdAt: string;
}

export interface AdminVerificationApplication {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  lawyerProfile: LawyerProfilePublic | null;
  company: CompanyPublic | null;
  documents: VerificationDocData[];
}

export interface KnowledgeArticleData {
  id: string;
  actCode: string;
  actNameRu: string;
  actNameKk: string;
  sectionNum: string;
  sectionTitleRu: string;
  sectionTitleKk: string;
  articleNum: string;
  titleRu: string;
  titleKk: string;
  textRu: string;
  textKk: string;
  simpleRu: string;
  simpleKk: string;
  adiletUrl: string;
  updatedAt: string;
  bookmarked?: boolean;
}

export interface LegalPassportData {
  userId: string;
  fullName: string;
  xp: number;
  level: number;
  levelCode: 'NOVICE' | 'SCHOLAR' | 'DEFENDER' | 'EXPERT';
  nextLevelXp: number;
  articlesRead: number;
  lessonsCompleted: number;
  quizzesPassed: number;
  documentsCreated: number;
  badges: string[];
  completedLessons: string[];
  readArticles: string[];
  startedAt: string;
  isMinor: boolean;
}

export interface PlatformStatsData {
  knowledgeArticlesCount: number;
  consultationsCount: number;
  verifiedLawyersCount: number;
  verifiedCompaniesCount: number;
  reviewsCount: number;
  languagesCount: number;
  isDemo: boolean;
}

export interface AdminAnalyticsData {
  dailyUsers: Array<{date: string; users: number; queries: number}>;
  topCategories: Array<{category: string; count: number}>;
  languageSplit: Array<{language: string; count: number}>;
  conversionRatePercent: number;
  totalQueries: number;
  totalDocuments: number;
  feedbackComplaints: Array<{
    id: string;
    vote: string;
    comment: string;
    questionText: string;
    createdAt: string;
  }>;
  recentReviews: ReviewData[];
}
