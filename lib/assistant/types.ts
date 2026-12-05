export type AssistantMode = 'learn' | 'defend' | 'lawyer-search';
export type AssistantLanguage = 'ru' | 'kk';

export interface AssistantMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantRequest {
  mode: AssistantMode;
  language: AssistantLanguage;
  isMinor: boolean;
  simplify?: boolean;
  systemPrompt: string;
  messages: AssistantMessage[];
  signal?: AbortSignal;
}

export type AssistantStreamEvent =
  | {type: 'chunk'; delta: string}
  | {type: 'done'; fullText: string}
  | {type: 'error'; message: string};

export interface AssistantProvider {
  readonly name: string;
  streamReply(request: AssistantRequest): AsyncIterable<AssistantStreamEvent>;
  completeReply(request: AssistantRequest): Promise<string>;
}
