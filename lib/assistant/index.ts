import {ExternalAssistantProvider} from './externalProvider.ts';
import {MockAssistantProvider} from './mockProvider.ts';
import type {AssistantProvider} from './types.ts';

export function getAssistantProvider(): AssistantProvider {
  const mode = (process.env.ASSISTANT_PROVIDER || 'mock').trim().toLowerCase();
  if (mode === 'external') {
    return new ExternalAssistantProvider();
  }
  return new MockAssistantProvider();
}

export * from './types.ts';
export {ExternalAssistantProvider} from './externalProvider.ts';
export {MockAssistantProvider} from './mockProvider.ts';
