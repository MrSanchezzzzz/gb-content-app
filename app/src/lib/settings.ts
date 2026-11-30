import { load, save } from './storage';

export type Settings = {
  anthropicKey: string;
  anthropicModel: string;
  effort: 'low' | 'medium' | 'high' | 'xhigh' | 'max';
  includeScreenshots: boolean;
  imageProvider: 'openai' | 'gemini' | 'manual';
  openaiKey: string;
  openaiModel: string;
  openaiQuality: string;
  geminiKey: string;
  geminiModel: string;
};

export const DEFAULT_SETTINGS: Settings = {
  anthropicKey: '',
  anthropicModel: 'claude-opus-5-5',
  effort: 'high',
  includeScreenshots: true,
  imageProvider: 'openai',
  openaiKey: '',
  openaiModel: 'gpt-image-2',
  openaiQuality: 'high',
  geminiKey: '',
  geminiModel: 'gemini-3.1-flash-image-preview',
};

export function getSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...load<Partial<Settings>>('settings', {}) };
}
export function saveSettings(s: Settings) {
  save('settings', s);
}
