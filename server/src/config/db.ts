import mongoose from 'mongoose';
import { dbConfig } from './db.config';
import { logger } from '../utils/logger';

export async function connectDB(): Promise<void> {
  try {
    mongoose.set('strictQuery', dbConfig.strictQuery);
    await mongoose.connect(dbConfig.uri);
    logger.info('MongoDB connection established successfully.');
  } catch (error) {
    logger.error({ error }, 'MongoDB connection error');
    process.exit(1);
  }
}
