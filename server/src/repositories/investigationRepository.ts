import { InvestigationModel, IInvestigationDocument, ITimelineEntry } from '../models/Investigation';
import mongoose from 'mongoose';

export class InvestigationRepository {
  async create(data: {
    userId: string;
    caseNumber: string;
    title: string;
    description?: string;
    searchQuery?: string;
    bookmarkedDetectionIds?: string[];
    timeline?: ITimelineEntry[];
    status?: 'active' | 'archived' | 'closed';
  }): Promise<IInvestigationDocument> {
    return InvestigationModel.create(data);
  }

  async findByUserId(userId: string): Promise<IInvestigationDocument[]> {
    return InvestigationModel.find({ userId })
      .sort({ createdAt: -1 })
      .populate('bookmarkedDetectionIds')
      .exec();
  }

  async findById(id: string): Promise<IInvestigationDocument | null> {
    return InvestigationModel.findById(id)
      .populate('bookmarkedDetectionIds')
      .exec();
  }

  async toggleBookmark(id: string, detectionId: string): Promise<IInvestigationDocument | null> {
    const investigation = await InvestigationModel.findById(id);
    if (!investigation) return null;

    const detObjectId = new mongoose.Types.ObjectId(detectionId);
    const index = investigation.bookmarkedDetectionIds.findIndex((bId) => bId.equals(detObjectId));

    if (index > -1) {
      investigation.bookmarkedDetectionIds.splice(index, 1);
    } else {
      investigation.bookmarkedDetectionIds.push(detObjectId);
    }

    return investigation.save();
  }

  async updateStatus(id: string, status: 'active' | 'archived' | 'closed'): Promise<IInvestigationDocument | null> {
    return InvestigationModel.findByIdAndUpdate(id, { status }, { new: true }).exec();
  }

  async countAll(): Promise<number> {
    return InvestigationModel.countDocuments().exec();
  }
}

export const investigationRepository = new InvestigationRepository();
