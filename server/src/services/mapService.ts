import { detectionRepository } from '../repositories/detectionRepository';
import { MapTrailQueryDto, TrailPointDto } from '../dtos/map.dto';
import { cacheHelper } from '../utils/cacheHelper';

export class MapService {
  async getMapTrail(dto: MapTrailQueryDto): Promise<TrailPointDto[]> {
    const queryStr = dto.query || '';
    const cacheKey = `cache:map:trail:${queryStr.trim().toLowerCase()}`;

    return cacheHelper.getOrSet(cacheKey, 120, async () => {
      let searchTerms = queryStr.trim().toLowerCase().split(/\s+/).filter(Boolean);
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
          ],
        }));
      }

      const rawDetections = await detectionRepository.findForTrail(orConditions);

      const sortedDetections: TrailPointDto[] = rawDetections
        .map((doc: any) => {
          const video = doc.videoId;
          let baseTime = new Date(0);
          if (video && video.recordingStartTime) {
            baseTime = new Date(video.recordingStartTime);
          }

          const absoluteTime = baseTime.getTime() + (doc.timestamp || 0) * 1000;

          return {
            id: doc._id.toString(),
            cameraId: doc.cameraId,
            cameraName: doc.cameraName,
            timestamp: doc.timestamp,
            formattedTime: doc.formattedTime,
            location: doc.location,
            frameUrl: doc.frameUrl,
            description: doc.description,
            videoTitle: video ? video.title : 'Unknown Stream',
            videoUrl: video ? video.fileUrl : '',
            absoluteTime,
          };
        })
        .sort((a, b) => a.absoluteTime - b.absoluteTime);

      return sortedDetections;
    });
  }
}

export const mapService = new MapService();
