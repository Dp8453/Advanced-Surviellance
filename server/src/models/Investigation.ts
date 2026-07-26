import mongoose, { Schema, Document } from 'mongoose';

export interface ITimelineEntry {
  detectionId: string;
  cameraName: string;
  cameraId: string;
  timestamp: number;
  formattedTime: string;
  confidence: number;
  frameUrl: string;
  description: string;
}

export interface IInvestigationDocument extends Document {
  userId: mongoose.Types.ObjectId;
  caseNumber: string;
  title: string;
  description: string;
  searchQuery: string;
  bookmarkedDetectionIds: mongoose.Types.ObjectId[];
  timeline: ITimelineEntry[];
  status: 'active' | 'archived' | 'closed';
  createdAt: Date;
  updatedAt: Date;
}

const TimelineEntrySchema = new Schema(
  {
    detectionId: { type: String, required: true },
    cameraName: { type: String, required: true },
    cameraId: { type: String, required: true },
    timestamp: { type: Number, required: true },
    formattedTime: { type: String, required: true },
    confidence: { type: Number, required: true },
    frameUrl: { type: String, required: true },
    description: { type: String, required: true },
  },
  { _id: false }
);

const InvestigationSchema: Schema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    caseNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    searchQuery: {
      type: String,
      default: '',
    },
    bookmarkedDetectionIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Detection',
      },
    ],
    timeline: [TimelineEntrySchema],
    status: {
      type: String,
      enum: ['active', 'archived', 'closed'],
      default: 'active',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const InvestigationModel = mongoose.model<IInvestigationDocument>('Investigation', InvestigationSchema);
