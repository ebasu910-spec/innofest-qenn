import zlib from 'node:zlib';
import {describe, expect, it} from 'vitest';
import {botResponseSchema, calculateAge, isMinorBirthDate} from '../shared/validation.ts';
import {
  calculateSubscriptionPrice,
  resolveCompanyTierByLawyerCount,
} from '../shared/pricing.config.ts';
import {rankLawyers} from '../server/services/recommendations.ts';
import {generateLegalDocx, generateLegalPdf} from '../server/services/documents.ts';
import {db} from '../server/db.ts';
import {searchKnowledgeBaseRag} from '../server/services/rag.ts';
import {
  calculateAlimonyKzt,
  calculateCourtFeeKzt,
  calculatePenaltyKzt,
} from '../shared/calculators.config.ts';
import {
  awardPassportProgress,
  generatePassportPdf,
  getOrCreateLegalPassport,
} from '../server/services/passport.ts';
import {getReviewsForTarget, recalculateRatings} from '../server/services/queries.ts';

describe('Age calculation & minor protection', () => {
  it('correctly detects users under 18', () => {
    const refDate = new Date('2026-06-15T00:00:00Z');
    expect(calculateAge('2010-05-01', refDate)).toBe(16);
    expect(isMinorBirthDate('2010-05-01', refDate)).toBe(true);
    expect(isMinorBirthDate('2008-06-16', refDate)).toBe(true);
  });

  it('correctly detects adult users 18+', () => {
    const refDate = new Date('2026-06-15T00:00:00Z');
    expect(calculateAge('2008-06-15', refDate)).toBe(18);
    expect(isMinorBirthDate('2008-06-15', refDate)).toBe(false);
    expect(isMinorBirthDate('1991-02-10', refDate)).toBe(false);
  });
});

describe('Lawyer recommendation ranking', () => {
  it('prioritizes category match, won cases, and review keywords alongside rating', () => {
    const ranked = rankLawyers(
      [
        {
          id: 'generalist',
          ratingAvg: 4.8,
          reviewsCount: 5,
          specialization: ['Уголовное право'],
          wonCasesByCategory: {'Уголовное право': 4},
          reviewTexts: [{text: 'Хороший адвокат по ДТП', caseCategory: 'Уголовное право'}],
        },
        {
          id: 'labor-specialist',
          ratingAvg: 4.7,
          reviewsCount: 4,
          specialization: ['Трудовое право'],
          wonCasesByCategory: {'Трудовое право': 3},
          reviewTexts: [
            {text: 'Помог восстановиться на работе после незаконного увольнения', caseCategory: 'Трудовое право'},
          ],
        },
      ],
      'Трудовое право',
      'незаконное увольнение с работы'
    );

    expect(ranked[0].id).toBe('labor-specialist');
    expect(ranked[0].recommendationScore).toBeGreaterThan(ranked[1].recommendationScore);
  });
});

describe('AI 3-block Zod schema validation', () => {
  it('validates complete structured response with document draft', () => {
    const valid = botResponseSchema.safeParse({
      offTopic: false,
      clarification: 'Увольнение без основания нарушает ТК РК.',
      laws: [
        {
          act: 'Трудовой кодекс РК',
          article: 'ст. 52',
          summary: 'Исчерпывающий перечень оснований расторжения трудового договора.',
          url: 'https://adilet.zan.kz/rus/docs/K1500000414',
        },
      ],
      solution: 'Подайте обращение в инспекцию труда.',
      askLawyerType: true,
      recommendedCategory: 'Трудовое право',
      documentDraft: {
        type: 'Заявление',
        recipient: 'В Государственную инспекцию труда',
        sender: 'Иванов И.И.',
        title: 'О восстановлении нарушенных трудовых прав',
        facts: 'Работодатель расторг трудовой договор без письменного уведомления и акта.',
        legalBasis: 'Статья 52 Трудового кодекса Республики Казахстан.',
        request: 'Провести проверку и обязать работодателя восстановить меня на работе.',
        attachments: 'Копия трудового договора.',
      },
    });
    expect(valid.success).toBe(true);
  });

  it('validates off-topic guardrail response', () => {
    const offTopic = botResponseSchema.safeParse({
      offTopic: true,
      offTopicMessage: 'Я консультирую только по законам Республики Казахстан.',
      clarification: 'Вопрос не относится к законодательству РК.',
      laws: [],
      solution: 'Задайте вопрос о ваших правах или правовой ситуации в РК.',
    });
    expect(offTopic.success).toBe(true);
  });
});

describe('Company subscription pricing config', () => {
  it('resolves tiers by staff count and calculates 20% yearly discount', () => {
    expect(resolveCompanyTierByLawyerCount(3)).toBe('UP_TO_5');
    expect(resolveCompanyTierByLawyerCount(15)).toBe('UP_TO_15');
    expect(resolveCompanyTierByLawyerCount(32)).toBe('UP_TO_50');
    expect(resolveCompanyTierByLawyerCount(80)).toBe('OVER_50');

    const monthlyPrivate = calculateSubscriptionPrice({
      targetType: 'PRIVATE_LAWYER',
      period: 'MONTHLY',
    });
    const yearlyPrivate = calculateSubscriptionPrice({
      targetType: 'PRIVATE_LAWYER',
      period: 'YEARLY',
    });
    expect(yearlyPrivate.priceKzt).toBe(Math.round(monthlyPrivate.priceKzt * 12 * 0.8));

    const yearlyCompany = calculateSubscriptionPrice({
      targetType: 'LAW_COMPANY',
      period: 'YEARLY',
      seatsTier: 'UP_TO_15',
    });
    expect(yearlyCompany.seatsLimit).toBe(15);
    expect(yearlyCompany.priceKzt).toBe(912000);
  });
});

describe('Legal document export (PDF & DOCX)', () => {
  it('generates non-empty Cyrillic + Kazakh PDF and DOCX buffers', async () => {
    const draft = {
      type: 'Заявление',
      recipient: 'В Суд г. Астана',
      sender: 'Ахметов Ерлан Ғабитұлы',
      title: 'Құқық қорғау туралы өтініш',
      facts: 'Қазақстан Республикасы Конституциясының 13-бабына сәйкес құқығым бұзылды.',
      legalBasis: 'ҚР Азаматтық кодексінің 9-бабы.',
      request: 'Бұзылған құқықты қалпына келтіруді сұраймын.',
      attachments: 'Жеке куәлік көшірмесі.',
    };

    const pdfBuf = await generateLegalPdf(draft);
    expect(pdfBuf.subarray(0, 4).toString('ascii')).toBe('%PDF');
    expect(pdfBuf.length).toBeGreaterThan(1000);

    const docxBuf = await generateLegalDocx(draft);
    // DOCX is a ZIP archive starting with PK
    expect(docxBuf.subarray(0, 2).toString('ascii')).toBe('PK');
    expect(docxBuf.length).toBeGreaterThan(1000);
  });

  it('embeds Kazakh letters and Kazakh structural headings inside DOCX XML and A5 passport PDF', async () => {
    const extractZipEntryText = (zipBuf: Buffer, targetFileName: string): string => {
      let offset = 0;
      while (offset + 30 < zipBuf.length) {
        const sig = zipBuf.readUInt32LE(offset);
        if (sig !== 0x04034b50) break;
        const method = zipBuf.readUInt16LE(offset + 8);
        const compressedSize = zipBuf.readUInt32LE(offset + 18);
        const fileNameLen = zipBuf.readUInt16LE(offset + 26);
        const extraLen = zipBuf.readUInt16LE(offset + 28);
        const nameStart = offset + 30;
        const fileName = zipBuf.subarray(nameStart, nameStart + fileNameLen).toString('utf8');
        const dataStart = nameStart + fileNameLen + extraLen;
        const dataEnd = dataStart + compressedSize;
        if (fileName === targetFileName) {
          const payload = zipBuf.subarray(dataStart, dataEnd);
          const raw = method === 8 ? zlib.inflateRawSync(payload) : payload;
          return raw.toString('utf8');
        }
        offset = dataEnd;
      }
      return '';
    };

    const allKkLetters = 'ӘәҒғҚқҢңӨөҰұҮүҺһІі';
    const docxKk = await generateLegalDocx(
      {
        type: 'Өтініш',
        recipient: 'Астана қаласының Еңбек инспекциясына',
        sender: `Сәрсенов Нұрлан (${allKkLetters})`,
        title: 'Еңбек құқығын қорғау туралы өтініш',
        facts: `Жұмыс беруші жалақы төлемей отыр. Барлық қазақ әріптері: ${allKkLetters}.`,
        legalBasis: 'ҚР Еңбек кодексінің 113-бабы.',
        request: 'Жалақы берешегін және өсімпұлды өндіруді сұраймын.',
        attachments: 'Еңбек шартының көшірмесі.',
      },
      'kk'
    );

    const docXml = extractZipEntryText(docxKk, 'word/document.xml');
    expect(docXml).toContain(allKkLetters);
    expect(docXml).toContain('Кімнен:');
    expect(docXml).toContain('Құқықтық негіздеме:');
    expect(docXml).toContain('СҰРАЙМЫН:');
    expect(docXml).toContain('Қосымшалар:');
    expect(docXml).toContain('Күні:');
    expect(docXml).toContain('Қолы:');

    const pdfKk = await generateLegalPdf(
      {
        type: 'Өтініш',
        recipient: 'Астана қаласының сотына',
        sender: `Ахметов Ерлан (${allKkLetters})`,
        title: 'Талап арыз',
        facts: `Мән-жайлар: ${allKkLetters}`,
        legalBasis: 'ҚР АК 9-бабы',
        request: 'Талапты қанағаттандыруды сұраймын.',
        attachments: 'Көшірме.',
      },
      'kk'
    );
    expect(pdfKk.subarray(0, 4).toString('ascii')).toBe('%PDF');
    expect(pdfKk.length).toBeGreaterThan(1000);
  });
});

describe('Legal calculators config & formulas', () => {
  it('computes court fee, alimony shares, and Art. 353 penalty accurately', () => {
    const fee = calculateCourtFeeKzt({claimKind: 'PROPERTY_INDIVIDUAL', claimAmountKzt: 500000});
    expect(fee.feeKzt).toBe(5000);

    const alimony2 = calculateAlimonyKzt(300000, 2);
    expect(alimony2.amountKzt).toBe(100000);
    expect(alimony2.shareLabel).toContain('1/3');

    const penalty = calculatePenaltyKzt({principalKzt: 1000000, daysOverdue: 30, dailyRatePercent: 0.1});
    expect(penalty.penaltyKzt).toBe(30000);
    expect(penalty.usedAnnualOrDailyNoteKk).toContain('күн');

    const nbPenalty = calculatePenaltyKzt({principalKzt: 365000, daysOverdue: 10});
    expect(nbPenalty.usedAnnualOrDailyNoteKk).toContain('ҚР АК 353-бабы');
  });

  it('localizes legal categories and document types into Kazakh cleanly', async () => {
    const {localizeDocumentType, localizeLegalCategory} = await import('../shared/categories.ts');
    expect(localizeLegalCategory('Трудовое право', true)).toBe('Еңбек құқығы');
    expect(localizeLegalCategory('Трудовое право', false)).toBe('Трудовое право');
    expect(localizeDocumentType('Заявление', true)).toBe('ӨТІНІШ');
    expect(localizeDocumentType('Претензия', true)).toBe('ТАЛАП-НАРАЗЫЛЫҚ');
  });
});

describe('Bilingual RAG, Legal Passport & Review Moderation', () => {
  it('retrieves expected RK articles in Russian and Kazakh queries', () => {
    const ruHits = searchKnowledgeBaseRag('не выплатили зарплату задержка пеня', 4);
    expect(ruHits.some((a) => a.id === 'tk-113')).toBe(true);

    const kkHits = searchKnowledgeBaseRag('сот шешімінсіз тұрғын үйден шығару', 4);
    expect(kkHits.some((a) => a.id === 'const-25')).toBe(true);
  });

  it('creates Legal Passport, awards XP without duplicates, and exports A5 PDF', async () => {
    const userRow = db
      .prepare(`SELECT id FROM users WHERE email = 'minor15@zakon.kz'`)
      .get() as {id: string} | undefined;
    expect(userRow?.id).toBeTruthy();

    const p0 = getOrCreateLegalPassport(userRow!.id);
    expect(p0).not.toBeNull();
    expect(p0!.isMinor).toBe(true);

    const uniqueItem = `test-article-${Date.now()}`;
    const p1 = awardPassportProgress({userId: userRow!.id, action: 'READ_ARTICLE', itemId: uniqueItem});
    const xpAfterFirst = p1!.xp;
    const p2 = awardPassportProgress({userId: userRow!.id, action: 'READ_ARTICLE', itemId: uniqueItem});
    expect(p2!.xp).toBe(xpAfterFirst);

    const pdfBuf = await generatePassportPdf(p2!);
    expect(pdfBuf.subarray(0, 4).toString('ascii')).toBe('%PDF');
    expect(pdfBuf.length).toBeGreaterThan(800);

    const pdfKkBuf = await generatePassportPdf(p2!, 'kk');
    expect(pdfKkBuf.subarray(0, 4).toString('ascii')).toBe('%PDF');
    expect(pdfKkBuf.length).toBeGreaterThan(800);
  });

  it('hides HIDDEN reviews from public list and recalculates rating', () => {
    const lawyerRow = db.prepare(`SELECT id FROM lawyer_profiles LIMIT 1`).get() as {id: string} | undefined;
    expect(lawyerRow?.id).toBeTruthy();

    const authorRow = db
      .prepare(`SELECT id FROM users WHERE email = 'adult@zakon.kz'`)
      .get() as {id: string} | undefined;
    expect(authorRow?.id).toBeTruthy();

    const testRevId = `test-rev-${Date.now()}`;
    db.prepare(
      `INSERT INTO reviews (id, author_id, author_name, lawyer_id, company_id, rating, text, case_category, moderation_status, created_at)
       VALUES (?, ?, 'Тест Гражданин', ?, NULL, 1, 'Тестовый скрываемый отзыв', 'Тест', 'HIDDEN', ?)`
    ).run(testRevId, authorRow!.id, lawyerRow!.id, new Date().toISOString());

    const visibleReviews = getReviewsForTarget({lawyerId: lawyerRow!.id});
    expect(visibleReviews.some((r) => r.id === testRevId)).toBe(false);

    recalculateRatings({lawyerId: lawyerRow!.id});
    const updated = db.prepare('SELECT rating_avg FROM lawyer_profiles WHERE id = ?').get(lawyerRow!.id) as {
      rating_avg: number;
    };
    expect(updated.rating_avg).toBeGreaterThan(1);

    db.prepare('DELETE FROM reviews WHERE id = ?').run(testRevId);
    recalculateRatings({lawyerId: lawyerRow!.id});
  });
});

describe('cleanText, MockAssistantProvider & bilingual directory data', () => {
  it('strips residual markdown symbols while keeping URLs intact', async () => {
    const {cleanText} = await import('../lib/cleanText.ts');
    const url = 'https://adilet.zan.kz/rus/docs/K950001000_';
    const raw = `## **Важно**: [Статья 13](${url}) {проверка}_тест`;
    const cleaned = cleanText(raw);
    expect(cleaned).toContain(url);
    expect(cleaned.replace(url, '')).not.toMatch(/[*_#{}[\]]/);
  });

  it('streams RU/KK responses, enforces minor mode, and guards off-topic queries', async () => {
    const {MockAssistantProvider} = await import('../../lib/assistant/index.ts');
    const provider = new MockAssistantProvider();

    const collect = async (req: Parameters<typeof provider.streamReply>[0]) => {
      const chunks: string[] = [];
      let fullText = '';
      for await (const ev of provider.streamReply(req)) {
        if (ev.type === 'chunk') chunks.push(ev.delta);
        if (ev.type === 'done') fullText = ev.fullText;
      }
      return {chunks, parsed: botResponseSchema.parse(JSON.parse(fullText))};
    };

    const kkDefend = await collect({
      mode: 'defend',
      language: 'kk',
      isMinor: false,
      systemPrompt: 'test',
      messages: [{role: 'user', content: 'Маған жалақы төлемеді, өтініш жазу керек'}],
    });
    expect(kkDefend.chunks.length).toBeGreaterThan(0);
    expect(kkDefend.parsed.offTopic).toBe(false);
    expect(kkDefend.parsed.documentDraft).toBeTruthy();

    const minorRes = await collect({
      mode: 'defend',
      language: 'ru',
      isMinor: true,
      systemPrompt: 'test',
      messages: [{role: 'user', content: 'Нужна помощь с жалобой в школе'}],
    });
    expect(minorRes.parsed.askLawyerType).toBe(false);
    expect(minorRes.parsed.documentDraft?.isParentAppeal).toBe(true);

    const offTopicRes = await collect({
      mode: 'learn',
      language: 'ru',
      isMinor: false,
      systemPrompt: 'test',
      messages: [{role: 'user', content: 'Подскажи рецепт борща на обед'}],
    });
    expect(offTopicRes.parsed.offTopic).toBe(true);
  });

  it('returns bilingual Kazakh fields for seeded lawyers and companies', async () => {
    const {getApprovedLawyerCards, getApprovedCompanyCards} = await import('../server/services/queries.ts');
    const lawyers = getApprovedLawyerCards();
    const companies = getApprovedCompanyCards();

    expect(lawyers.length).toBeGreaterThan(0);
    expect(lawyers.some((l) => Boolean(l.specializationKk?.length && l.bioKk))).toBe(true);
    expect(companies.length).toBeGreaterThan(0);
    expect(companies.some((c) => Boolean(c.nameKk && c.descriptionKk))).toBe(true);
  });
});

describe('Realistic lawyer stats, rating smoothing, validation & phone masking (V7)', () => {
  it('enforces age vs experience, case outcome consistency, and validateLawyer rules across all seeded lawyers', async () => {
    const {getApprovedLawyerCards} = await import('../server/services/queries.ts');
    const {validateLawyer} = await import('../shared/lawyerStats.ts');

    const lawyers = getApprovedLawyerCards({exposePhone: true});
    expect(lawyers.length).toBeGreaterThanOrEqual(8);

    const currentYear = new Date().getFullYear();
    const seenPhones = new Set<string>();

    for (const lawyer of lawyers) {
      const row = db
        .prepare(
          `SELECT lp.cases_won, lp.cases_lost, lp.cases_settled, u.created_at
           FROM lawyer_profiles lp
           JOIN users u ON u.id = lp.user_id
           WHERE lp.id = ?`
        )
        .get(lawyer.id) as {
        cases_won: number;
        cases_lost: number;
        cases_settled: number;
        created_at: string;
      };

      const age = currentYear - lawyer.birthYear;
      expect(lawyer.experienceYears).toBeLessThanOrEqual(age - 22);
      expect(lawyer.careerStartYear).toBeGreaterThanOrEqual(lawyer.birthYear + 22);
      expect(lawyer.licenseIssuedYear).toBeGreaterThanOrEqual(lawyer.careerStartYear + 1);
      expect(row.cases_won + row.cases_lost + row.cases_settled).toBe(lawyer.casesClosed);
      expect(lawyer.bio).toContain(String(lawyer.experienceYears));
      expect(lawyer.ratingAvg).toBeLessThan(5.0);
      expect(lawyer.publicPhone).toBeTruthy();
      expect(seenPhones.has(lawyer.publicPhone)).toBe(false);
      seenPhones.add(lawyer.publicPhone);

      expect(
        validateLawyer(
          {
            birthYear: lawyer.birthYear,
            careerStartYear: lawyer.careerStartYear,
            licenseIssuedYear: lawyer.licenseIssuedYear,
            experienceYears: lawyer.experienceYears,
            casesClosed: lawyer.casesClosed,
            casesWon: row.cases_won,
            casesLost: row.cases_lost,
            casesSettled: row.cases_settled,
            casesActive: lawyer.casesActive,
            specializations: lawyer.specialization,
            bio: lawyer.bio,
            reviewsCount: lawyer.reviewsCount,
            ratingAvg: lawyer.ratingAvg,
            registeredAt: row.created_at,
          },
          currentYear
        )
      ).toBe(true);
    }

    // Invalid unrealistic data (16 years experience with only 2 closed cases) must fail validation
    expect(() =>
      validateLawyer(
        {
          birthYear: 1984,
          careerStartYear: currentYear - 16,
          licenseIssuedYear: currentYear - 15,
          experienceYears: 16,
          casesClosed: 2,
          casesWon: 2,
          casesLost: 0,
          casesSettled: 0,
          casesActive: 3,
          specializations: ['Трудовое право', 'Гражданское право'],
          bio: 'Адвокат, стаж 16 лет.',
          reviewsCount: 5,
          ratingAvg: 4.5,
        },
        currentYear
      )
    ).toThrow();
  });

  it('applies Bayesian smoothing for few reviews, marks newcomers (<3), and protects phone numbers', async () => {
    const {computeSmoothedRating, isNewOnPlatform, maskPhone} = await import('../shared/lawyerStats.ts');
    const {getApprovedLawyerCards, getApprovedCompanyCards} = await import('../server/services/queries.ts');

    expect(computeSmoothedRating(10, 2)).toBeLessThan(4.5); // (5*4.0 + 10)/(5+2) = 4.3
    expect(isNewOnPlatform(2)).toBe(true);
    expect(isNewOnPlatform(3)).toBe(false);
    expect(maskPhone('+77014829361')).toBe('+7 701 ••• •• 61');

    const maskedLawyers = getApprovedLawyerCards({exposePhone: false});
    expect(maskedLawyers.every((l) => l.publicPhone === '' && l.maskedPhone.includes('•••'))).toBe(true);
    expect(maskedLawyers.some((l) => l.isNewOnPlatform && l.reviewsCount < 3)).toBe(true);

    const companies = getApprovedCompanyCards({exposePhone: false});
    expect(companies.every((c) => c.lawyersCount > 0 && c.publicPhone === '' && c.maskedPhone.includes('•••'))).toBe(
      true
    );
    const eligibleTop = companies.filter((c) => c.lawyersCount >= 2 && c.reviewsCount >= 10);
    expect(eligibleTop.length).toBeGreaterThan(0);
  });
});

describe('Gemini conversational chat service & grounding helpers', () => {
  it('builds core system instruction verbatim with RU/KK, simplify, and minor addenda', async () => {
    const {buildConversationalSystemPrompt, KALKAN_CORE_SYSTEM_INSTRUCTION} = await import('../server/ai/prompts.ts');

    const promptRu = buildConversationalSystemPrompt({
      mode: 'LEARN',
      language: 'ru',
      isMinor: false,
      simplify: true,
    });
    expect(promptRu.startsWith(KALKAN_CORE_SYSTEM_INSTRUCTION)).toBe(true);
    expect(promptRu).toContain('С 1 июля 2026 года действует новая Конституция РК');
    expect(promptRu).toContain('ОБЪЯСНИ ПРОЩЕ');

    const promptKkMinor = buildConversationalSystemPrompt({
      mode: 'DEFEND',
      language: 'kk',
      isMinor: true,
      simplify: false,
    });
    expect(promptKkMinor).toContain('Қазақ тілі');
    expect(promptKkMinor).toContain('111');
  });

  it('extracts and prioritizes official adilet.zan.kz grounding sources while blocking unsafe URLs', async () => {
    const {extractGroundingSources} = await import('../server/ai/geminiChatService.ts');

    const sources = extractGroundingSources([
      {
        groundingMetadata: {
          groundingChunks: [
            {web: {uri: 'https://example.org/blog', title: 'Блог'}},
            {web: {uri: 'https://adilet.zan.kz/rus/docs/K1500000414', title: 'ТК РК — Әділет'}},
            {web: {uri: 'javascript:alert(1)', title: 'Unsafe'}},
            {web: {uri: 'https://adilet.zan.kz/rus/docs/K1500000414', title: 'Duplicate'}},
          ],
        },
      },
    ]);

    expect(sources).toHaveLength(2);
    expect(sources[0].uri).toContain('adilet.zan.kz');
    expect(sources.some((s) => s.uri.startsWith('javascript:'))).toBe(false);
  });

  it('maps multi-turn conversation history cleanly and formats bilingual errors', async () => {
    const {
      buildGeminiContents,
      mapGeminiErrorToUserMessage,
      MissingGeminiKeyError,
    } = await import('../server/ai/geminiChatService.ts');

    const contents = buildGeminiContents(
      [
        {sender: 'USER', text: 'Привет!'},
        {sender: 'BOT', text: 'Здравствуйте! Чем помочь по законам РК?'},
      ],
      'Мне задержали зарплату'
    );
    expect(contents).toHaveLength(3);
    expect(contents[0].role).toBe('user');
    expect(contents[1].role).toBe('model');
    expect(contents[2].role).toBe('user');

    expect(mapGeminiErrorToUserMessage(new MissingGeminiKeyError(), 'ru')).toContain('GEMINI_API_KEY');
    expect(mapGeminiErrorToUserMessage(new MissingGeminiKeyError(), 'kk')).toContain('GEMINI_API_KEY');
    expect(mapGeminiErrorToUserMessage(new Error('429 RESOURCE_EXHAUSTED'), 'ru')).toContain('лимит');
  });

  it('deduplicates retried user turns and replaces regenerated bot replies cleanly', async () => {
    const {getAssistantSessionMessages, prepareSessionTurn} = await import('../server/routes/assistant.ts');
    const userRow = db
      .prepare(`SELECT id FROM users WHERE email = 'adult@zakon.kz'`)
      .get() as {id: string} | undefined;
    expect(userRow?.id).toBeTruthy();

    const firstTurn = prepareSessionTurn({
      userId: userRow!.id,
      requestedSessionId: null,
      rawMessage: 'Первый вопрос по договору аренды',
      chatMode: 'LEARN',
      isRetry: false,
    });
    expect(firstTurn.historyItems).toHaveLength(0);

    // Retry after failed assistant response must not insert a duplicate USER row
    const retryTurn = prepareSessionTurn({
      userId: userRow!.id,
      requestedSessionId: firstTurn.sessionId,
      rawMessage: 'Первый вопрос по договору аренды',
      chatMode: 'LEARN',
      isRetry: true,
    });
    expect(retryTurn.sessionId).toBe(firstTurn.sessionId);
    expect(retryTurn.historyItems).toHaveLength(0);
    expect(getAssistantSessionMessages(firstTurn.sessionId)).toHaveLength(1);

    // Simulate a saved BOT reply, then regenerate that last reply
    db.prepare(
      'INSERT INTO chat_messages (id, session_id, sender, text, structured_json, created_at) VALUES (?, ?, ?, ?, NULL, ?)'
    ).run(`bot-old-${Date.now()}`, firstTurn.sessionId, 'BOT', 'Старый ответ бота', new Date().toISOString());

    const regenTurn = prepareSessionTurn({
      userId: userRow!.id,
      requestedSessionId: firstTurn.sessionId,
      rawMessage: 'Первый вопрос по договору аренды',
      chatMode: 'LEARN',
      isRetry: true,
    });
    expect(regenTurn.historyItems).toHaveLength(0);
    const msgsAfterRegen = getAssistantSessionMessages(firstTurn.sessionId);
    expect(msgsAfterRegen).toHaveLength(1);
    expect(msgsAfterRegen[0].sender).toBe('USER');

    // Clean up test session
    db.prepare('DELETE FROM chat_sessions WHERE id = ?').run(firstTurn.sessionId);
  });
});




