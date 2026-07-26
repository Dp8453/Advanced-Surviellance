import { investigationRepository } from '../repositories/investigationRepository';
import { CreateInvestigationDto, ToggleBookmarkDto } from '../dtos/investigation.dto';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

export class InvestigationService {
  async createInvestigation(userId: string, dto: CreateInvestigationDto) {
    const caseNumber = `INV-${Date.now().toString(36).toUpperCase()}`;

    logger.info({ userId, caseNumber, title: dto.title }, 'Creating enterprise investigation case');

    const investigation = await investigationRepository.create({
      userId,
      caseNumber,
      title: dto.title,
      description: dto.description || '',
      searchQuery: dto.searchQuery || '',
      bookmarkedDetectionIds: dto.bookmarkedDetectionIds || [],
      timeline: dto.timeline || [],
      status: 'active',
    });

    return investigation;
  }

  async getUserInvestigations(userId: string) {
    return investigationRepository.findByUserId(userId);
  }

  async getInvestigationById(id: string) {
    const investigation = await investigationRepository.findById(id);
    if (!investigation) {
      throw new AppError('Investigation case not found.', 404);
    }
    return investigation;
  }

  async toggleBookmark(id: string, dto: ToggleBookmarkDto) {
    const updated = await investigationRepository.toggleBookmark(id, dto.detectionId);
    if (!updated) {
      throw new AppError('Investigation case not found.', 404);
    }
    return updated;
  }

  async exportInvestigationReport(id: string) {
    const investigation = await investigationRepository.findById(id);
    if (!investigation) {
      throw new AppError('Investigation case not found.', 404);
    }

    const report = {
      caseNumber: investigation.caseNumber,
      title: investigation.title,
      description: investigation.description,
      status: investigation.status,
      searchQuery: investigation.searchQuery,
      createdAt: investigation.createdAt,
      totalTimelineEntries: investigation.timeline.length,
      bookmarkedCount: investigation.bookmarkedDetectionIds.length,
      timelineReconstruction: investigation.timeline.map((t, idx) => ({
        step: idx + 1,
        cameraName: t.cameraName,
        cameraId: t.cameraId,
        timestamp: t.timestamp,
        formattedTime: t.formattedTime,
        confidenceScore: `${Math.round(t.confidence * 100)}%`,
        frameUrl: t.frameUrl,
        incidentDescription: t.description,
      })),
      bookmarkedItems: investigation.bookmarkedDetectionIds,
      deepLinkUrl: `http://localhost:5000/api/investigations/${investigation._id}`,
    };

    return report;
  }
}

export const investigationService = new InvestigationService();
