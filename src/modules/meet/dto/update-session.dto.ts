import { z } from 'zod';

export const UpdateSessionSchema = z.object({
  title: z.string().min(3).max(255).optional(),
  agenda: z.string().max(2000).optional(),
  scheduledAt: z.string().datetime().optional(),
  durationMin: z.number().int().min(15).max(240).optional(),
  report: z.string().max(5000).optional(),
  isConfirmed: z.boolean().optional(),
});

export type UpdateSessionDto = z.infer<typeof UpdateSessionSchema>;
