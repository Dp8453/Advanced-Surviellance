import { z } from 'zod';

export const uploadVideoSchema = {
  body: z.object({
    cameraName: z.string().min(1, 'Camera name is required'),
    cameraId: z.string().min(1, 'Camera ID is required'),
    ipAddress: z.string().min(1, 'IP address is required'),
    latitude: z.union([z.string(), z.number()]).refine(val => !isNaN(Number(val)), {
      message: 'Latitude must be a valid number',
    }),
    longitude: z.union([z.string(), z.number()]).refine(val => !isNaN(Number(val)), {
      message: 'Longitude must be a valid number',
    }),
    recordingStartTime: z.string().min(1, 'Recording start time is required'),
  }),
};

export const deleteVideoSchema = {
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid Video ID format'),
  }),
};
