import fs from 'node:fs';
import PDFDocument from 'pdfkit';
import {AlignmentType, Document, Packer, Paragraph, TextRun} from 'docx';
import {BRAND_CONFIG} from '../../lib/brand.config.ts';
import type {LegalDocumentDraft} from '../../shared/types.ts';

const REGULAR_FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const BOLD_FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';

const KAZAKH_CHARS_RE = /[әғқңөұүһіӘҒҚҢӨҰҮҺІ]/;

const KK_MONTHS = [
  'қаңтар',
  'ақпан',
  'наурыз',
  'сәуір',
  'мамыр',
  'маусым',
  'шілде',
  'тамыз',
  'қыркүйек',
  'қазан',
  'қараша',
  'желтоқсан',
];

function resolveDocLanguage(draft: LegalDocumentDraft, explicit?: 'ru' | 'kk'): 'ru' | 'kk' {
  if (explicit === 'kk' || explicit === 'ru') return explicit;
  const combined = `${draft.title} ${draft.facts} ${draft.legalBasis} ${draft.request}`;
  return KAZAKH_CHARS_RE.test(combined) ? 'kk' : 'ru';
}

function formatDocumentDate(lang: 'ru' | 'kk', now = new Date()): string {
  if (lang === 'kk') {
    const day = now.getDate();
    const month = KK_MONTHS[now.getMonth()] || '';
    const year = now.getFullYear();
    return `${year} ж. ${day} ${month}`;
  }
  return now.toLocaleDateString('ru-KZ', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export async function generateLegalPdf(
  draft: LegalDocumentDraft,
  explicitLanguage?: 'ru' | 'kk'
): Promise<Buffer> {
  const lang = resolveDocLanguage(draft, explicitLanguage);
  const isKk = lang === 'kk';

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({size: 'A4', margin: 56});
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const hasRegular = fs.existsSync(REGULAR_FONT);
    const hasBold = fs.existsSync(BOLD_FONT);
    if (hasRegular) doc.registerFont('Main', REGULAR_FONT);
    if (hasBold) doc.registerFont('MainBold', BOLD_FONT);

    const fontRegular = hasRegular ? 'Main' : 'Helvetica';
    const fontBold = hasBold ? 'MainBold' : 'Helvetica-Bold';

    const today = formatDocumentDate(lang);

    // Header block (Кому / От кого) right-aligned
    doc.font(fontBold).fontSize(10.5).text(draft.recipient, {align: 'right'});
    doc.moveDown(0.5);
    doc.font(fontRegular).fontSize(10.5).text(`${isKk ? 'Кімнен' : 'От'}: ${draft.sender}`, {align: 'right'});
    doc.moveDown(1.8);

    // Document type & title centered
    doc.font(fontBold).fontSize(13).text(draft.type.toUpperCase(), {align: 'center'});
    if (draft.title) {
      doc.moveDown(0.3);
      doc.font(fontBold).fontSize(11.5).text(draft.title, {align: 'center'});
    }
    doc.moveDown(1.2);

    // Facts
    doc.font(fontRegular).fontSize(11).text(draft.facts, {align: 'justify', lineGap: 4});
    doc.moveDown(0.9);

    // Legal basis
    if (draft.legalBasis.trim()) {
      doc.font(fontBold).fontSize(11).text(isKk ? 'Құқықтық негіздеме:' : 'Правовое обоснование:', {align: 'left'});
      doc.moveDown(0.3);
      doc.font(fontRegular).fontSize(11).text(draft.legalBasis, {align: 'justify', lineGap: 4});
      doc.moveDown(0.9);
    }

    // Request
    doc.font(fontBold).fontSize(11).text(isKk ? 'СҰРАЙМЫН:' : 'ПРОШУ:', {align: 'center'});
    doc.moveDown(0.4);
    doc.font(fontRegular).fontSize(11).text(draft.request, {align: 'justify', lineGap: 4});
    doc.moveDown(1.0);

    // Attachments
    if (draft.attachments.trim()) {
      doc.font(fontBold).fontSize(10.5).text(isKk ? 'Қосымшалар:' : 'Приложения:');
      doc.font(fontRegular).fontSize(10.5).text(draft.attachments, {lineGap: 3});
      doc.moveDown(1.2);
    }

    // Footer date & signature
    doc.moveDown(1);
    doc
      .font(fontRegular)
      .fontSize(10.5)
      .text(
        isKk
          ? `Күні: ${today}                    Қолы: _______________`
          : `Дата: ${today}                    Подпись: _______________`
      );
    doc.moveDown(1.5);
    doc
      .font(fontRegular)
      .fontSize(8.5)
      .fillColor('#666666')
      .text(
        isKk
          ? `«${BRAND_CONFIG.name}» порталында жасалды · ${BRAND_CONFIG.tagline.kk} (${BRAND_CONFIG.supportEmail})`
          : `Сформировано в «${BRAND_CONFIG.name}» · ${BRAND_CONFIG.taglineRu} (${BRAND_CONFIG.supportEmail})`,
        {
          align: 'left',
        }
      );

    // Subtle circular QALQAN watermark seal near bottom-right
    const sealX = doc.page.width - 96;
    const sealY = doc.page.height - 96;
    doc.save();
    doc.opacity(0.22);
    doc.circle(sealX, sealY, 28).lineWidth(1.2).stroke('#B8860B');
    doc.circle(sealX, sealY, 23).lineWidth(0.7).dash(2, {space: 2}).stroke('#B8860B');
    doc.undash();
    doc.font(fontBold).fontSize(6.5).fillColor('#B8860B').text('ҚАЛҚАН', sealX - 24, sealY - 7, {width: 48, align: 'center'});
    doc
      .font(fontRegular)
      .fontSize(5.5)
      .fillColor('#B8860B')
      .text(isKk ? 'ТЕКСЕРІЛДІ' : 'ПРОВЕРЕНО', sealX - 24, sealY + 2, {width: 48, align: 'center'});
    doc.restore();

    doc.end();
  });
}

export async function generateLegalDocx(
  draft: LegalDocumentDraft,
  explicitLanguage?: 'ru' | 'kk'
): Promise<Buffer> {
  const lang = resolveDocLanguage(draft, explicitLanguage);
  const isKk = lang === 'kk';
  const today = formatDocumentDate(lang);

  const makeParagraphs = (text: string) =>
    text
      .split('\n')
      .filter((line) => line.trim().length > 0)
      .map(
        (line) =>
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: {after: 140, line: 276},
            children: [new TextRun({text: line, size: 24, font: 'Times New Roman'})],
          })
      );

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: {after: 80},
            children: [new TextRun({text: draft.recipient, bold: true, size: 22, font: 'Times New Roman'})],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: {after: 320},
            children: [new TextRun({text: `${isKk ? 'Кімнен' : 'От'}: ${draft.sender}`, size: 22, font: 'Times New Roman'})],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: {after: 120},
            children: [new TextRun({text: draft.type.toUpperCase(), bold: true, size: 28, font: 'Times New Roman'})],
          }),
          ...(draft.title
            ? [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: {after: 240},
                  children: [new TextRun({text: draft.title, bold: true, size: 24, font: 'Times New Roman'})],
                }),
              ]
            : []),
          ...makeParagraphs(draft.facts),
          ...(draft.legalBasis.trim()
            ? [
                new Paragraph({
                  spacing: {before: 160, after: 80},
                  children: [
                    new TextRun({
                      text: isKk ? 'Құқықтық негіздеме:' : 'Правовое обоснование:',
                      bold: true,
                      size: 24,
                      font: 'Times New Roman',
                    }),
                  ],
                }),
                ...makeParagraphs(draft.legalBasis),
              ]
            : []),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: {before: 200, after: 120},
            children: [new TextRun({text: isKk ? 'СҰРАЙМЫН:' : 'ПРОШУ:', bold: true, size: 24, font: 'Times New Roman'})],
          }),
          ...makeParagraphs(draft.request),
          ...(draft.attachments.trim()
            ? [
                new Paragraph({
                  spacing: {before: 200, after: 80},
                  children: [
                    new TextRun({
                      text: isKk ? 'Қосымшалар:' : 'Приложения:',
                      bold: true,
                      size: 22,
                      font: 'Times New Roman',
                    }),
                  ],
                }),
                ...makeParagraphs(draft.attachments),
              ]
            : []),
          new Paragraph({
            spacing: {before: 360, after: 180},
            children: [
              new TextRun({
                text: isKk
                  ? `Күні: ${today}                    Қолы: _______________`
                  : `Дата: ${today}                    Подпись: _______________`,
                size: 22,
                font: 'Times New Roman',
              }),
            ],
          }),
          new Paragraph({
            spacing: {before: 120},
            children: [
              new TextRun({
                text: isKk
                  ? `«${BRAND_CONFIG.name}» порталында жасалды (${BRAND_CONFIG.supportEmail})`
                  : `Сформировано на портале «${BRAND_CONFIG.name}» (${BRAND_CONFIG.supportEmail})`,
                size: 18,
                color: '666666',
                font: 'Times New Roman',
              }),
            ],
          }),
        ],
      },
    ],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}
