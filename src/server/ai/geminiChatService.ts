import { GoogleGenAI } from "@google/genai";
import type {
  ChatMessageData,
  ChatMode,
  GroundingSource,
  KnowledgeArticleData,
  Language,
} from '../../shared/types.ts';
import {isStructuredBotResponse} from '../../shared/types.ts';
import {buildConversationalSystemPrompt} from './prompts.ts';

export const GEMINI_CHAT_MODEL = 'gemini-3.1-flash-lite';

export class MissingGeminiKeyError extends Error {
  constructor(language: Language = 'ru') {
    super(
      language === 'kk'
        ? 'Gemini API кілті (GEMINI_API_KEY) орнатылмаған. Орта параметрлерінде кілтті көрсетіңіз.'
        : 'API-ключ Gemini (GEMINI_API_KEY) не задан. Пожалуйста, укажите ключ в переменных окружения.'
    );
    this.name = 'MissingGeminiKeyError';
  }
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isOfficialKazakhSource(uri: string): number {
  const lower = uri.toLowerCase();
  if (lower.includes('adilet.zan.kz')) return 0;
  if (lower.includes('zan.kz') || lower.includes('akorda.kz') || lower.includes('gov.kz')) return 1;
  if (lower.endsWith('.kz') || lower.includes('.kz/')) return 2;
  return 3;
}

export function extractGroundingSources(candidates: unknown): GroundingSource[] {
  if (!Array.isArray(candidates)) return [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];

  for (const candidate of candidates) {
    const meta = (candidate as {groundingMetadata?: {groundingChunks?: Array<{web?: {uri?: string; title?: string}}>}})
      ?.groundingMetadata;
    const chunks = meta?.groundingChunks;
    if (!Array.isArray(chunks)) continue;

    for (const chunk of chunks) {
      const uri = typeof chunk?.web?.uri === 'string' ? chunk.web.uri.trim() : '';
      if (!uri || !isSafeHttpUrl(uri) || seen.has(uri)) continue;
      seen.add(uri);

      let title = typeof chunk?.web?.title === 'string' ? chunk.web.title.trim() : '';
      if (!title) {
        try {
          title = new URL(uri).hostname;
        } catch {
          title = uri;
        }
      }
      sources.push({title, uri});
    }
  }

  return sources.sort((a, b) => isOfficialKazakhSource(a.uri) - isOfficialKazakhSource(b.uri)).slice(0, 8);
}

export function mergeGroundingSources(existing: GroundingSource[], incoming: GroundingSource[]): GroundingSource[] {
  if (incoming.length === 0) return existing;
  const map = new Map<string, GroundingSource>();
  for (const src of existing) {
    map.set(src.uri, src);
  }
  for (const src of incoming) {
    if (!map.has(src.uri)) {
      map.set(src.uri, src);
    }
  }
  return Array.from(map.values())
    .sort((a, b) => isOfficialKazakhSource(a.uri) - isOfficialKazakhSource(b.uri))
    .slice(0, 8);
}

export function buildGeminiContents(
  history: Array<{sender?: 'USER' | 'BOT'; role?: 'user' | 'assistant'; text?: string; content?: string; structured?: unknown}>,
  currentUserMessage: string
): Array<{role: string; parts: Array<{text: string}>}> {
  const mapped: Array<{role: string; parts: Array<{text: string}>}> = [];

  for (const item of history.slice(-14)) {
    const isBot = item.sender === 'BOT' || item.role === 'assistant';
    let text = (item.text ?? item.content ?? '').trim();

    if (isBot && isStructuredBotResponse(item.structured as ChatMessageData['structured'])) {
      const s = item.structured as {clarification: string; solution?: string};
      text = [s.clarification, s.solution].filter(Boolean).join('\n\n').trim();
    }

    if (!text) continue;
    const role = isBot ? 'model' : 'user';
    const prev = mapped[mapped.length - 1];
    if (prev && prev.role === role) {
      prev.parts = [...(prev.parts || []), {text}];
    } else {
      mapped.push({role, parts: [{text}]});
    }
  }

  while (mapped.length > 0 && mapped[0].role !== 'user') {
    mapped.shift();
  }

  const last = mapped[mapped.length - 1];
  if (last && last.role === 'user') {
    const lastText = (last.parts?.[0] as {text?: string} | undefined)?.text?.trim();
    if (lastText !== currentUserMessage.trim()) {
      mapped.push({role: 'user', parts: [{text: currentUserMessage}]});
    }
  } else {
    mapped.push({role: 'user', parts: [{text: currentUserMessage}]});
  }

  return mapped;
}

export function mapGeminiErrorToUserMessage(err: unknown, language: Language): string {
  const isKk = language === 'kk';
  if (err instanceof MissingGeminiKeyError) {
    return err.message;
  }
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  const lower = rawMsg.toLowerCase();
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return isKk
      ? 'Gemini API сұраныстарының лимиті асып кетті (429 қатесі). Кейінірек қайталаңыз.'
      : 'Превышен лимит запросов к Gemini API (ошибка 429). Повторите попытку позже.';
  }
  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key')) {
    return isKk
      ? 'Gemini API кіруге тыйым салынды немесе кілт қате (403 қатесі). API кілтін тексеріңіз.'
      : 'Доступ к Gemini API запрещен или ключ недействителен (ошибка 403). Проверьте GEMINI_API_KEY.';
  }
  if (lower.includes('400') || lower.includes('invalid_argument')) {
    return isKk
      ? 'Gemini API сұранысы қате (400 қатесі).'
      : 'Неверный запрос к Gemini API (ошибка 400).';
  }
  return isKk
    ? `Gemini API қатесі: ${rawMsg}`
    : `Ошибка обращения к Gemini API: ${rawMsg}`;
}

export async function streamGeminiLegalChat(params: {
  mode: ChatMode;
  language: Language;
  isMinor: boolean;
  simplify: boolean;
  ragArticles: KnowledgeArticleData[];
  history: Array<{sender?: 'USER' | 'BOT'; role?: 'user' | 'assistant'; text?: string; content?: string; structured?: unknown}>;
  userMessage: string;
  signal?: AbortSignal;
  onChunk: (delta: string) => void;
}): Promise<{text: string; groundingSources: GroundingSource[]}> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new MissingGeminiKeyError(params.language);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const systemInstruction = buildConversationalSystemPrompt({
    mode: params.mode,
    isMinor: params.isMinor,
    language: params.language,
    simplify: params.simplify,
    ragContext: params.ragArticles,
  });

  const contents = buildGeminiContents(params.history, params.userMessage);

  const responseStream = await ai.models.generateContentStream({
    model: 'gemini-3.1-flash-lite',
    contents,
    config: {
      systemInstruction,
    },
  });

  let fullText = '';
  const candidates: unknown[] = [];

  for await (const chunk of responseStream) {
    if (params.signal?.aborted) {
      break;
    }
    const delta = chunk.text || '';
    if (delta) {
      fullText += delta;
      params.onChunk(delta);
    }
    if ((chunk as {candidates?: unknown[]}).candidates) {
      candidates.push(...((chunk as {candidates?: unknown[]}).candidates || []));
    }
  }

  const groundingSources = extractGroundingSources(candidates);

  return {
    text: fullText.trim() || (params.language === 'kk' ? 'Жауап алынбады.' : 'Ответ не получен.'),
    groundingSources,
  };
}
