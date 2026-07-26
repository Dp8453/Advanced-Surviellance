import { env } from './env';

export const geminiConfig = {
  apiKey: env.GEMINI_API_KEY,
  modelName: 'gemini-2.5-flash',
  isConfigured: !!env.GEMINI_API_KEY,
};
