import { EmbeddingModel, IEmbeddingDocument } from '../models/Embedding';

export class EmbeddingRepository {
  async create(data: {
    detectionId: string;
    videoId: string;
    cameraId: string;
    text: string;
    embedding: number[];
    dimensions?: number;
    modelName?: string;
    metadata?: Record<string, any>;
  }): Promise<IEmbeddingDocument> {
    return EmbeddingModel.create(data);
  }

  async insertMany(batch: Array<{
    detectionId: string;
    videoId: string;
    cameraId: string;
    text: string;
    embedding: number[];
    dimensions?: number;
    modelName?: string;
    metadata?: Record<string, any>;
  }>): Promise<IEmbeddingDocument[]> {
    return (EmbeddingModel.insertMany(batch) as unknown) as Promise<IEmbeddingDocument[]>;
  }

  async findByDetectionId(detectionId: string): Promise<IEmbeddingDocument | null> {
    return EmbeddingModel.findOne({ detectionId }).exec();
  }

  async countAll(): Promise<number> {
    return EmbeddingModel.countDocuments().exec();
  }
}

export const embeddingRepository = new EmbeddingRepository();
