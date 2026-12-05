import {db} from '../db.ts';
import type {KnowledgeArticleData} from '../../shared/types.ts';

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
  keywords: string;
  adilet_url: string;
  updated_at: string;
}

const SYNONYM_MAP: Record<string, string[]> = {
  зарплат: ['еңбекақы', 'труд', 'оплата', '113', 'работодатель', 'задержка'],
  жалақы: ['зарплата', 'труд', '113', 'еңбек', 'өсімпұл'],
  увол: ['расторжение', '52', '160', 'согласительная', 'труд'],
  алимент: ['дети', 'семья', '139', '138', 'кобс', 'развод'],
  полиц: ['задержание', '16', '77', 'упк', 'адвокат', 'протокол', 'ұстау'],
  ұстау: ['задержание', 'полиция', '16', 'упк', 'адвокат'],
  товар: ['потребитель', 'брак', 'возврат', '14', '30', 'магазин', 'тауар'],
  тауар: ['товар', 'тұтынушы', 'потребитель', 'возврат'],
  школ: ['образование', '30', 'буллинг', 'ребёнок', 'мектеп'],
  буллинг: ['ребёнок', '111', 'травля', 'школа', 'бала'],
  квартир: ['жилище', '25', 'выселение', 'аренда', 'жкх', 'тұрғын'],
  акимат: ['госорган', 'аппк', 'жалоба', '136', '91', 'eotinish'],
  конституц: ['ценности', 'права', 'свобода', 'закон'],
  власт: ['народ', 'референдум', 'выборы', 'источник'],
  переписк: ['частная', 'жизнь', 'тайна', '18', 'достоинство'],
};

function tokenize(text: string): string[] {
  const base = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  const expanded = new Set<string>(base);
  for (const token of base) {
    for (const [stem, syns] of Object.entries(SYNONYM_MAP)) {
      if (token.includes(stem)) {
        for (const s of syns) expanded.add(s);
      }
    }
  }
  return Array.from(expanded);
}

export function mapKnowledgeRow(r: KnowledgeRow): KnowledgeArticleData {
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
  };
}

export function searchKnowledgeBaseRag(query: string, topK = 4): KnowledgeArticleData[] {
  const rows = db.prepare('SELECT * FROM knowledge_articles').all() as unknown as KnowledgeRow[];
  const qTokens = tokenize(query);
  if (qTokens.length === 0) {
    return rows.slice(0, topK).map(mapKnowledgeRow);
  }

  const scored = rows.map((row) => {
    const haystack = [
      row.title_ru,
      row.title_kk,
      row.text_ru,
      row.text_kk,
      row.simple_ru,
      row.simple_kk,
      row.keywords,
      row.article_num,
      row.act_name_ru,
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    for (const tok of qTokens) {
      if (row.keywords.toLowerCase().includes(tok)) score += 3.5;
      if (row.title_ru.toLowerCase().includes(tok) || row.title_kk.toLowerCase().includes(tok)) score += 3;
      if (row.article_num.toLowerCase() === tok) score += 5;
      if (haystack.includes(tok)) score += 1.2;
    }

    return {row, score};
  });

  const relevant = scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((item) => mapKnowledgeRow(item.row));

  return relevant;
}
