import { z } from 'zod';

export const CreateSessionSchema = z.object({
  projectId: z.string().uuid('ID projet invalide'),
  studentId: z.string().uuid('ID étudiant invalide'),
  title: z.string().min(3, 'Au moins 3 caractères').max(255),
  agenda: z.string().max(2000).optional(),
  scheduledAt: z
    .string()
    .datetime({ message: 'Date/heure invalide' })
    .refine(
      (d) => new Date(d) > new Date(),
      'La session doit être planifiée dans le futur',
    ),
  durationMin: z
    .number()
    .int()
    .min(15, 'Durée minimale : 15 minutes')
    .max(240, 'Durée maximale : 4 heures')
    .default(60),
});

export type CreateSessionDto = z.infer<typeof CreateSessionSchema>;
