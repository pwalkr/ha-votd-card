import type { VerseSource } from './source';
import { youversion } from './youversion';

export const DEFAULT_SOURCE = 'youversion';

export const sources: Record<string, VerseSource> = {
  youversion,
};
