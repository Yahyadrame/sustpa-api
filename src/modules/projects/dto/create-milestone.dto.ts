import { z } from 'zod';

export const CreateMilestoneSchema = z.object({
  title: z.string().min(3).max(255),
  description: z.string().optional(),
  dueDate: z.string().datetime({ message: 'Date invalide' }),
  order: z.number().int().positive().default(1),
  // ✅ NOUVEAU — optionnel à la création, modifiable via set-final
  isFinal: z.boolean().optional().default(false),
});

export type CreateMilestoneDto = z.infer<typeof CreateMilestoneSchema>;
