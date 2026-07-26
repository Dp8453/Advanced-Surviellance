import { env } from './env';

export const mapsConfig = {
  apiKey: env.GOOGLE_MAPS_API_KEY,
  isConfigured: !!env.GOOGLE_MAPS_API_KEY,
};
