import { env } from './env';

export const dbConfig = {
  uri: env.MONGODB_URI,
  strictQuery: true,
};
