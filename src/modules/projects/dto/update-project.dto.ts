import { z } from 'zod';

export const UpdateProjectSchema = z.object({
  title: z.string().min(5).max(255).optional(),
  description: z.string().min(20).optional(),
  type: z.enum(['PFE', 'MEMOIRE', 'THESE']).optional(),
  rejectionReason: z.string().min(10).optional(),
});

export type UpdateProjectDto = z.infer<typeof UpdateProjectSchema>;
