import { z } from 'zod';

export const createInvestigationSchema = z.object({
  title: z.string().min(3, 'Investigation title must be at least 3 characters long'),
  description: z.string().optional(),
  searchQuery: z.string().optional(),
  bookmarkedDetectionIds: z.array(z.string()).optional(),
  timeline: z
    .array(
      z.object({
        detectionId: z.string(),
        cameraName: z.string(),
        cameraId: z.string(),
        timestamp: z.number(),
        formattedTime: z.string(),
        confidence: z.number(),
        frameUrl: z.string(),
        description: z.string(),
      })
    )
    .optional(),
});

export const toggleBookmarkSchema = z.object({
  detectionId: z.string().min(1, 'Detection ID is required'),
});
