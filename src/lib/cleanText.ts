/**
 * Strips residual Markdown symbols, stray brackets, and noisy whitespace
 * from AI-generated or template strings so the UI displays clean plain text.
 */
export function cleanText(raw: string | null | undefined): string {
  if (!raw) return '';

  const urls: string[] = [];
  const withPlaceholders = raw.replace(/https?:\/\/[^\s<>()]+/gi, (match) => {
    const idx = urls.length;
    urls.push(match);
    return `@@URL${idx}@@`;
  });

  const cleaned = withPlaceholders
    .replace(/&nbsp;/gi, ' ')
    .replace(/&mdash;/gi, '—')
    .replace(/```[a-zA-Z]*\n?/g, '')
    .replace(/```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s*/gm, '')
    .replace(/[*_#{}[\]]+/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return cleaned.replace(/@@URL(\d+)@@/g, (_m, i) => urls[Number(i)] || '');
}

export function formatArticleChip(act: string, article: string): string {
  const cleanArticle = cleanText(article);
  const cleanAct = cleanText(act)
    .replace(/Республики Казахстан/gi, 'РК')
    .replace(/Қазақстан Республикасының/gi, 'ҚР');

  if (!cleanArticle) return cleanAct;
  if (!cleanAct) return cleanArticle;
  if (cleanArticle.toLowerCase().includes(cleanAct.toLowerCase().slice(0, 8))) {
    return cleanArticle;
  }
  return `${cleanArticle} (${cleanAct})`;
}
