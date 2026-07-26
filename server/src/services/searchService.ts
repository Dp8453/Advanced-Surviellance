import { detectionRepository } from '../repositories/detectionRepository';
import { embeddingService } from './embeddingService';
import { SearchQueryDto, DetectionResponseDto } from '../dtos/search.dto';
import { cacheHelper } from '../utils/cacheHelper';
import { cosineSimilarity } from '../utils/vectorMath';
import { logger } from '../utils/logger';

export class SearchService {
  async searchDetections(dto: SearchQueryDto): Promise<DetectionResponseDto[]> {
    const queryStr = (dto.query || '').trim();
    const cacheKey = `cache:search:${queryStr.toLowerCase()}`;

    return cacheHelper.getOrSet(cacheKey, 120, async () => {
      logger.info({ query: queryStr }, 'Executing natural language hybrid semantic search');

      // 1. Generate query 768-dimensional vector embedding
      let queryVector: number[] = [];
      if (queryStr.length > 0) {
        queryVector = await embeddingService.generateEmbedding(queryStr);
      }

      // 2. Build keyword / regex search terms
      const searchTerms = queryStr.toLowerCase().split(/\s+/).filter(Boolean);
      let orConditions: any[] = [];

      if (searchTerms.length === 0) {
        orConditions = [{}];
      } else {
        orConditions = searchTerms.map((term) => ({
          $or: [
            { 'clothing.shirt_type': { $regex: term, $options: 'i' } },
            { 'clothing.shirt_color': { $regex: term, $options: 'i' } },
            { 'clothing.pants_type': { $regex: term, $options: 'i' } },
            { 'clothing.pants_color': { $regex: term, $options: 'i' } },
            { accessories: { $regex: term, $options: 'i' } },
            { tags: { $regex: term, $options: 'i' } },
            { description: { $regex: term, $options: 'i' } },
            { gender_estimate: { $regex: term, $options: 'i' } },
            { cameraName: { $regex: term, $options: 'i' } },
          ],
        }));
      }

      // 3. Fetch candidate detections from database
      const candidates = await detectionRepository.findByConditions(searchTerms.length > 0 ? [{ $or: orConditions }] : [{}]);

      // 4. Calculate Hybrid Relevance Score for each candidate
      const scoredCandidates = candidates.map((det: any) => {
        // A. Vector Cosine Similarity Score (0.0 to 1.0)
        let vectorScore = 0;
        if (queryVector.length > 0 && det.embedding && det.embedding.length > 0) {
          vectorScore = cosineSimilarity(queryVector, det.embedding);
        }

        // B. Keyword Match Ratio (0.0 to 1.0)
        let keywordMatches = 0;
        const textContent = `${det.description} ${det.tags ? det.tags.join(' ') : ''} ${det.clothing.shirt_color} ${det.clothing.shirt_type} ${det.clothing.pants_color} ${det.clothing.pants_type} ${det.cameraName}`.toLowerCase();
        
        for (const term of searchTerms) {
          if (textContent.includes(term)) {
            keywordMatches++;
          }
        }
        const keywordScore = searchTerms.length > 0 ? keywordMatches / searchTerms.length : 1.0;

        // C. Confidence Score (0.0 to 1.0)
        const confidenceScore = det.confidence || 0.5;

        // D. Hybrid Weight Formula: 50% Vector Similarity + 35% Keyword Match + 15% Confidence
        const hybridScore = (0.50 * vectorScore) + (0.35 * keywordScore) + (0.15 * confidenceScore);

        return {
          det,
          hybridScore,
          vectorScore,
          keywordScore,
        };
      });

      // 5. Sort candidates by Hybrid Relevance Score in descending order
      scoredCandidates.sort((a, b) => b.hybridScore - a.hybridScore);

      // 6. Format Top-K Response Payload preserving API contracts
      const formattedDetections: DetectionResponseDto[] = scoredCandidates.map(({ det }) => ({
        id: det._id.toString(),
        videoId: det.videoId?._id ? det.videoId._id.toString() : det.videoId ? det.videoId.toString() : '',
        videoTitle: det.videoId?.title || det.cameraName || 'CCTV Video Stream',
        videoUrl: det.videoId?.fileUrl || '',
        timestamp: det.timestamp,
        formattedTime: det.formattedTime,
        confidence: det.confidence,
        cameraName: det.cameraName,
        cameraId: det.cameraId,
        location: det.location,
        clothing: det.clothing,
        accessories: det.accessories || [],
        gender_estimate: det.gender_estimate,
        description: det.description,
        tags: det.tags || [],
        frameUrl: det.frameUrl,
      }));

      return formattedDetections;
    });
  }
}

export const searchService = new SearchService();
