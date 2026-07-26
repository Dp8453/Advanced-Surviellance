import { FilterQuery } from 'mongoose';
import Detection from '../models/Detection';
import { IDetection, IDetectionDocument } from '../interfaces/models.interface';

export class DetectionRepository {
  async findById(id: string): Promise<IDetectionDocument | null> {
    return Detection.findById(id).exec();
  }

  async updateEmbedding(id: string, embedding: number[]): Promise<IDetectionDocument | null> {
    return Detection.findByIdAndUpdate(id, { embedding }, { new: true }).exec();
  }

  async deleteManyByVideoId(videoId: string) {
    return Detection.deleteMany({ videoId });
  }

  async insertMany(detections: Partial<IDetection>[]): Promise<IDetectionDocument[]> {
    return Detection.insertMany(detections) as unknown as IDetectionDocument[];
  }

  async countAll(): Promise<number> {
    return Detection.countDocuments({});
  }

  async findByConditions(orConditions: FilterQuery<IDetection>[]): Promise<IDetectionDocument[]> {
    return Detection.find({ $and: orConditions })
      .populate('videoId', 'title fileUrl status')
      .sort({ confidence: -1 });
  }

  async findForTrail(orConditions: FilterQuery<IDetection>[]): Promise<IDetectionDocument[]> {
    return Detection.find({ $and: orConditions }).populate({
      path: 'videoId',
      select: 'recordingStartTime title fileUrl',
    });
  }
}

export const detectionRepository = new DetectionRepository();
