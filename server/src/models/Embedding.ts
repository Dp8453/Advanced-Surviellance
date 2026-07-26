import mongoose, { Schema, Document } from 'mongoose';

export interface IEmbeddingDocument extends Document {
  detectionId: mongoose.Types.ObjectId;
  videoId: mongoose.Types.ObjectId;
  cameraId: string;
  text: string;
  embedding: number[];
  dimensions: number;
  modelName: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const EmbeddingSchema: Schema = new Schema(
  {
    detectionId: {
      type: Schema.Types.ObjectId,
      ref: 'Detection',
      required: true,
      index: true,
    },
    videoId: {
      type: Schema.Types.ObjectId,
      ref: 'Video',
      required: true,
      index: true,
    },
    cameraId: {
      type: String,
      required: true,
      index: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
    embedding: {
      type: [Number],
      required: true,
    },
    dimensions: {
      type: Number,
      default: 768,
    },
    modelName: {
      type: String,
      default: 'text-embedding-004',
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

export const EmbeddingModel = mongoose.model<IEmbeddingDocument>('Embedding', EmbeddingSchema);
