import { GoogleGenerativeAI } from '@google/generative-ai';
import crypto from 'crypto';
import { geminiConfig } from '../config/gemini.config';
import { embeddingRepository } from '../repositories/embeddingRepository';
import { detectionRepository } from '../repositories/detectionRepository';
import { redisService } from './redisService';
import { cacheHelper } from '../utils/cacheHelper';
import { aiCircuitBreaker } from '../utils/circuitBreaker';
import { aiQuotaTracker } from '../utils/aiQuotaTracker';
import { logger } from '../utils/logger';

export class EmbeddingService {
  private genAI: GoogleGenerativeAI | null = null;
  private readonly dimensions: number = 768;

  constructor() {
    if (geminiConfig.apiKey && geminiConfig.apiKey !== 'your_gemini_api_key') {
      this.genAI = new GoogleGenerativeAI(geminiConfig.apiKey);
    }
  }

  /**
   * Generates a 768-dimensional vector embedding for text payload with Redis caching & CircuitBreaker.
   */
  async generateEmbedding(text: string): Promise<number[]> {
    const textHash = crypto.createHash('md5').update(text.trim().toLowerCase()).digest('hex');
    const cacheKey = `cache:embedding:${textHash}`;

    // 1. Check Redis Embedding Cache (24h TTL)
    const cachedVector = await cacheHelper.get<number[]>(cacheKey);
    if (cachedVector && Array.isArray(cachedVector) && cachedVector.length > 0) {
      aiQuotaTracker.recordCacheHit();
      logger.debug({ textHash }, '[EmbeddingService] Redis embedding cache hit');
      return cachedVector;
    }

    // 2. Execute with CircuitBreaker state protection
    const vector = await aiCircuitBreaker.execute(
      async () => {
        if (this.genAI) {
          aiQuotaTracker.recordCall(100); // Record API call & tokens
          const model = this.genAI.getGenerativeModel({ model: 'text-embedding-004' });
          const result = await model.embedContent(text);
          if (result.embedding?.values && result.embedding.values.length > 0) {
            return this.normalizeVector(result.embedding.values);
          }
        }
        return this.generateDeterministicVector(text);
      },
      async () => {
        // Fallback strategy on circuit open or API failure
        return this.generateDeterministicVector(text);
      }
    );

    // 3. Cache generated vector in Redis (24-hour TTL)
    await cacheHelper.set(cacheKey, vector, 86400);

    return vector;
  }

  /**
   * Generates vector embeddings for a batch of text items.
   */
  async generateBatchEmbeddings(texts: string[]): Promise<number[][]> {
    logger.info({ batchSize: texts.length }, 'Processing batch vector embedding generation with Redis caching');
    const embeddings: number[][] = [];
    for (const text of texts) {
      const vec = await this.generateEmbedding(text);
      embeddings.push(vec);
    }
    return embeddings;
  }

  /**
   * Stores vector embeddings in Embedding collection and updates Detection documents.
   */
  async storeEmbeddings(
    records: Array<{
      detectionId: string;
      videoId: string;
      cameraId: string;
      text: string;
      embedding: number[];
      metadata?: Record<string, any>;
    }>
  ): Promise<void> {
    if (records.length === 0) return;

    logger.info({ count: records.length }, 'Storing vector embeddings in database repository');

    // Save to Embedding collection
    await embeddingRepository.insertMany(records);

    // Update Detection documents with embedding vector
    for (const rec of records) {
      try {
        await detectionRepository.updateEmbedding(rec.detectionId, rec.embedding);
      } catch (err: any) {
        logger.error({ detectionId: rec.detectionId, err: err.message }, 'Failed to update detection embedding vector');
      }
    }
  }

  /**
   * Generates a 768-dim normalized feature vector fallback for offline/sandbox mode.
   */
  private generateDeterministicVector(text: string): number[] {
    const vector = new Array(this.dimensions).fill(0);
    const normalizedText = text.toLowerCase().trim();

    for (let i = 0; i < normalizedText.length; i++) {
      const charCode = normalizedText.charCodeAt(i);
      const index = (charCode * (i + 1) * 31) % this.dimensions;
      vector[index] += (charCode / 255.0);
    }

    return this.normalizeVector(vector);
  }

  /**
   * Normalizes a vector to unit length (L2 normalization).
   */
  private normalizeVector(vector: number[]): number[] {
    const norm = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
    if (norm === 0) return vector;
    return vector.map((val) => val / norm);
  }
}

export const embeddingService = new EmbeddingService();
