import { z } from 'zod';

export const searchQuerySchema = {
  query: z.object({
    query: z.string().optional(),
  }),
};
