import { GoogleGenAI, Type } from "@google/genai";
import {
  type BotStructuredResponse,
  type ChatMessageData,
  type ChatMode,
  type Language,
} from '../../shared/types.ts';
import {searchKnowledgeBaseRag} from '../services/rag.ts';
import {MissingGeminiKeyError} from './geminiChatService.ts';
import {buildSystemPrompt} from './prompts.ts';

export async function generateLegalBotReply(params: {
  mode: ChatMode;
  isMinor: boolean;
  language: Language;
  simplify?: boolean;
  history: ChatMessageData[];
  userMessage: string;
}): Promise<BotStructuredResponse> {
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

  const ragArticles = searchKnowledgeBaseRag(params.userMessage, 4);

  const systemInstruction = buildSystemPrompt({
    mode: params.mode,
    isMinor: params.isMinor,
    language: params.language,
    simplify: params.simplify,
    ragContext: ragArticles,
  });

  const historyContext = params.history
    .slice(-8)
    .map((m) => `${m.sender === 'USER' ? 'Пользователь' : 'Бот'}: ${m.text}`)
    .join('\n');

  const prompt = `История диалога:\n${historyContext}\n\nТекущий вопрос пользователя: "${params.userMessage}"`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-lite',
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          offTopic: {type: Type.BOOLEAN},
          offTopicMessage: {type: Type.STRING},
          clarification: {type: Type.STRING},
          laws: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                act: {type: Type.STRING},
                article: {type: Type.STRING},
                summary: {type: Type.STRING},
                url: {type: Type.STRING},
                verifiedAt: {type: Type.STRING},
              },
            },
          },
          solution: {type: Type.STRING},
          checklist: {type: Type.ARRAY, items: {type: Type.STRING}},
          riskNotes: {type: Type.STRING},
          askLawyerType: {type: Type.BOOLEAN},
          recommendedCategory: {type: Type.STRING},
          documentDraft: {
            type: Type.OBJECT,
            properties: {
              type: {type: Type.STRING},
              recipient: {type: Type.STRING},
              sender: {type: Type.STRING},
              title: {type: Type.STRING},
              facts: {type: Type.STRING},
              legalBasis: {type: Type.STRING},
              request: {type: Type.STRING},
              attachments: {type: Type.STRING},
              isParentAppeal: {type: Type.BOOLEAN},
            },
          },
        },
        required: ['offTopic', 'clarification', 'laws', 'solution'],
      },
    },
  });

  const rawText = response.text || '{}';
  const parsed = JSON.parse(rawText) as BotStructuredResponse;

  parsed.ragSources = ragArticles.map((a) => ({
    id: a.id,
    title: params.language === 'kk' ? a.titleKk : a.titleRu,
    act: params.language === 'kk' ? a.actNameKk : a.actNameRu,
    url: a.adiletUrl,
  }));

  return parsed;
}
