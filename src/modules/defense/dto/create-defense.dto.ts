import { z } from 'zod';

export const CreateDefenseSchema = z.object({
  projectId: z.string().uuid('ID projet invalide'),
  scheduledAt: z
    .string()
    .datetime({ message: 'Date/heure invalide' })
    .refine(
      (d) => new Date(d) > new Date(),
      'La soutenance doit être dans le futur',
    ),
  room: z.string().min(2, 'Salle requise').max(100),
});

export type CreateDefenseDto = z.infer<typeof CreateDefenseSchema>;
