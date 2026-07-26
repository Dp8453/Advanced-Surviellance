import Video from '../models/Video';
import { IVideo, IVideoDocument } from '../interfaces/models.interface';

export class VideoRepository {
  async findAllSortedByLatest(): Promise<IVideoDocument[]> {
    return Video.find({}).sort({ createdAt: -1 });
  }

  async findById(id: string): Promise<IVideoDocument | null> {
    return Video.findById(id);
  }

  async deleteById(id: string): Promise<IVideoDocument | null> {
    return Video.findByIdAndDelete(id);
  }

  async create(videoData: IVideo): Promise<IVideoDocument> {
    return Video.create(videoData);
  }

  async countAll(): Promise<number> {
    return Video.countDocuments({});
  }

  async countPendingProcessing(): Promise<number> {
    return Video.countDocuments({
      status: { $in: ['pending', 'uploading', 'extracting', 'analyzing'] },
    });
  }

  async aggregateStatusCounts(): Promise<{ _id: string; count: number }[]> {
    return Video.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  }

  async save(videoDoc: IVideoDocument): Promise<IVideoDocument> {
    return videoDoc.save();
  }
}

export const videoRepository = new VideoRepository();
