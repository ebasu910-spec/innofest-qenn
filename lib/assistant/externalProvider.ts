import type {AssistantMessage, AssistantProvider, AssistantRequest, AssistantStreamEvent} from './types.ts';

interface ExternalConfig {
  apiUrl: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
}

function readExternalConfig(): ExternalConfig {
  const apiUrl = process.env.ASSISTANT_API_URL?.trim() || '';
  const apiKey = process.env.ASSISTANT_API_KEY?.trim() || '';
  const model = process.env.ASSISTANT_MODEL?.trim() || 'default';
  const rawTimeout = Number(process.env.ASSISTANT_TIMEOUT_MS || '25000');
  const timeoutMs = Number.isFinite(rawTimeout)
    ? Math.max(1000, Math.min(120_000, rawTimeout))
    : 25_000;

  if (!apiUrl) {
    throw new Error('ASSISTANT_API_URL не настроен на сервере');
  }

  let parsed: URL;
  try {
    parsed = new URL(apiUrl);
  } catch {
    throw new Error('Некорректный формат ASSISTANT_API_URL');
  }

  if (!['http:', 'https:', 'ws:', 'wss:'].includes(parsed.protocol)) {
    throw new Error('Неподдерживаемый протокол ASSISTANT_API_URL');
  }

  return {apiUrl, apiKey, model, timeoutMs};
}

function extractDeltaFromPayload(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const obj = payload as Record<string, unknown>;

  if (typeof obj.delta === 'string') return obj.delta;
  if (typeof obj.text === 'string') return obj.text;
  if (typeof obj.content === 'string') return obj.content;
  if (typeof obj.reply === 'string') return obj.reply;
  if (typeof obj.message === 'string') return obj.message;

  if (Array.isArray(obj.choices) && obj.choices.length > 0) {
    const first = obj.choices[0] as Record<string, unknown>;
    if (first.delta && typeof first.delta === 'object') {
      const d = first.delta as Record<string, unknown>;
      if (typeof d.content === 'string') return d.content;
    }
    if (first.message && typeof first.message === 'object') {
      const m = first.message as Record<string, unknown>;
      if (typeof m.content === 'string') return m.content;
    }
    if (typeof first.text === 'string') return first.text;
  }

  return '';
}

function buildMessagesWithSystem(
  systemPrompt: string,
  messages: AssistantMessage[],
  inlineSystem: boolean
): Array<{role: 'system' | 'user' | 'assistant'; content: string}> {
  if (!inlineSystem) {
    return [{role: 'system', content: systemPrompt}, ...messages];
  }
  const cloned = messages.map((m) => ({...m}));
  const firstUserIdx = cloned.findIndex((m) => m.role === 'user');
  if (firstUserIdx >= 0) {
    cloned[firstUserIdx] = {
      role: 'user',
      content: `${systemPrompt}\n\n${cloned[firstUserIdx].content}`,
    };
  } else {
    cloned.unshift({role: 'user', content: systemPrompt});
  }
  return cloned;
}

function linkAbortSignals(callerSignal?: AbortSignal, timeoutMs = 25_000): {
  controller: AbortController;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error('Превышено время ожидания ответа от ассистента'));
  }, timeoutMs);

  const onCallerAbort = () => {
    controller.abort(new Error('Запрос отменён пользователем'));
  };

  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort(new Error('Запрос отменён пользователем'));
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, {once: true});
    }
  }

  return {
    controller,
    cleanup: () => {
      clearTimeout(timer);
      callerSignal?.removeEventListener('abort', onCallerAbort);
    },
  };
}

export class ExternalAssistantProvider implements AssistantProvider {
  readonly name = 'external';

  async completeReply(request: AssistantRequest): Promise<string> {
    let fullText = '';
    for await (const ev of this.streamReply(request)) {
      if (ev.type === 'error') {
        throw new Error(ev.message);
      }
      if (ev.type === 'done') {
        fullText = ev.fullText;
      }
    }
    if (!fullText.trim()) {
      throw new Error('Пустой ответ от внешнего ассистента');
    }
    return fullText;
  }

  async *streamReply(request: AssistantRequest): AsyncIterable<AssistantStreamEvent> {
    let cfg: ExternalConfig;
    try {
      cfg = readExternalConfig();
    } catch (err) {
      yield {type: 'error', message: err instanceof Error ? err.message : 'Ошибка конфигурации ассистента'};
      return;
    }

    if (cfg.apiUrl.startsWith('ws://') || cfg.apiUrl.startsWith('wss://')) {
      yield* this.streamWebSocket(cfg, request);
      return;
    }

    yield* this.streamHttp(cfg, request);
  }

  private async *streamWebSocket(
    cfg: ExternalConfig,
    request: AssistantRequest
  ): AsyncIterable<AssistantStreamEvent> {
    const {controller, cleanup} = linkAbortSignals(request.signal, cfg.timeoutMs);
    const queue: AssistantStreamEvent[] = [];
    let notify: (() => void) | null = null;
    let finished = false;

    const push = (ev: AssistantStreamEvent) => {
      queue.push(ev);
      if (notify) {
        const fn = notify;
        notify = null;
        fn();
      }
    };

    try {
      const ws = new WebSocket(cfg.apiUrl);
      let fullText = '';

      const onAbort = () => {
        finished = true;
        try {
          ws.close();
        } catch {
          // ignore
        }
        push({type: 'error', message: 'Прервано или превышено время ожидания'});
      };
      controller.signal.addEventListener('abort', onAbort, {once: true});

      ws.addEventListener('open', () => {
        ws.send(
          JSON.stringify({
            type: 'chat',
            model: cfg.model,
            mode: request.mode,
            language: request.language,
            isMinor: request.isMinor,
            system: request.systemPrompt,
            messages: request.messages,
            token: cfg.apiKey || undefined,
          })
        );
      });

      ws.addEventListener('message', (event) => {
        const raw = typeof event.data === 'string' ? event.data : String(event.data || '');
        if (!raw) return;
        try {
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          if (parsed.type === 'error' || typeof parsed.error === 'string') {
            finished = true;
            push({type: 'error', message: 'Внешний сервис вернул ошибку'});
            ws.close();
            return;
          }
          const delta = extractDeltaFromPayload(parsed);
          if (delta) {
            fullText += delta;
            push({type: 'chunk', delta});
          }
          if (parsed.done === true || parsed.type === 'done') {
            finished = true;
            const finalText = typeof parsed.fullText === 'string' ? parsed.fullText : fullText;
            push({type: 'done', fullText: finalText});
            ws.close();
          }
        } catch {
          fullText += raw;
          push({type: 'chunk', delta: raw});
        }
      });

      ws.addEventListener('error', () => {
        if (!finished) {
          finished = true;
          push({type: 'error', message: 'Ошибка WebSocket-соединения с ассистентом'});
        }
      });

      ws.addEventListener('close', () => {
        if (!finished) {
          finished = true;
          if (fullText.trim()) {
            push({type: 'done', fullText});
          } else {
            push({type: 'error', message: 'Соединение закрыто без ответа'});
          }
        }
      });

      while (!finished || queue.length > 0) {
        if (queue.length > 0) {
          yield queue.shift()!;
        } else {
          await new Promise<void>((resolve) => {
            notify = resolve;
          });
        }
      }
    } finally {
      cleanup();
    }
  }

  private async *streamHttp(
    cfg: ExternalConfig,
    request: AssistantRequest
  ): AsyncIterable<AssistantStreamEvent> {
    const {controller, cleanup} = linkAbortSignals(request.signal, cfg.timeoutMs);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream, application/json',
      };
      if (cfg.apiKey) {
        headers['Authorization'] = `Bearer ${cfg.apiKey}`;
      }

      const sendRequest = async (inlineSystem: boolean) => {
        const body = {
          model: cfg.model,
          stream: true,
          mode: request.mode,
          language: request.language,
          isMinor: request.isMinor,
          messages: buildMessagesWithSystem(request.systemPrompt, request.messages, inlineSystem),
        };
        return fetch(cfg.apiUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
          signal: controller.signal,
        });
      };

      let res = await sendRequest(false);

      // Automatic inline system-prompt fallback if upstream rejects `role: "system"`
      if ((res.status === 400 || res.status === 422) && !request.signal?.aborted) {
        const errBody = await res.text().catch(() => '');
        if (/system/i.test(errBody)) {
          res = await sendRequest(true);
        } else {
          yield {type: 'error', message: `Сервис ассистента вернул статус ${res.status}`};
          return;
        }
      }

      if (!res.ok) {
        yield {type: 'error', message: `Сервис ассистента вернул статус ${res.status}`};
        return;
      }

      const contentType = (res.headers.get('content-type') || '').toLowerCase();

      if (contentType.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let fullText = '';

        while (true) {
          const {done, value} = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, {stream: true});
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line || !line.startsWith('data:')) continue;
            const dataStr = line.slice(5).trim();
            if (!dataStr || dataStr === '[DONE]') continue;

            try {
              const parsed = JSON.parse(dataStr) as Record<string, unknown>;
              const delta = extractDeltaFromPayload(parsed);
              if (delta) {
                fullText += delta;
                yield {type: 'chunk', delta};
              }
            } catch {
              fullText += dataStr;
              yield {type: 'chunk', delta: dataStr};
            }
          }
        }

        if (!fullText.trim()) {
          yield {type: 'error', message: 'Поток ассистента завершился пустым ответом'};
          return;
        }
        yield {type: 'done', fullText};
        return;
      }

      // JSON or plain text single-response fallback
      const rawBody = await res.text();
      if (!rawBody.trim()) {
        yield {type: 'error', message: 'Пустой ответ от сервиса ассистента'};
        return;
      }

      let fullText = rawBody;
      if (contentType.includes('application/json') || rawBody.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(rawBody) as Record<string, unknown>;
          if (typeof parsed.clarification === 'string' && typeof parsed.solution === 'string') {
            fullText = JSON.stringify(parsed);
          } else {
            const extracted = extractDeltaFromPayload(parsed);
            if (extracted) fullText = extracted;
          }
        } catch {
          // keep rawBody as text
        }
      }

      yield {type: 'chunk', delta: fullText};
      yield {type: 'done', fullText};
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'AbortError'
          ? 'Превышено время ожидания ответа от ассистента'
          : err instanceof Error
          ? err.message
          : 'Ошибка соединения с внешним ассистентом';
      yield {type: 'error', message: msg};
    } finally {
      cleanup();
    }
  }
}
