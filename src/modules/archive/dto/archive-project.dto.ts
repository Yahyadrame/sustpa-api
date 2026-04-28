import { z } from 'zod';

export const ArchiveProjectSchema = z.object({
  notes: z.string().max(1000).optional(),
});

export type ArchiveProjectDto = z.infer<typeof ArchiveProjectSchema>;
