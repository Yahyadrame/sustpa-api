import { z } from 'zod';

export const UpdateDefenseSchema = z
  .object({
    scheduledAt: z
      .string()
      .datetime({ message: 'Date/heure invalide' })
      .optional(),
    room: z.string().min(2, 'Salle requise').max(100).optional(),
  })
  .refine((data) => data.scheduledAt || data.room, {
    message: 'Au moins un champ (date ou salle) doit être fourni',
    path: ['scheduledAt'],
  });

export type UpdateDefenseDto = z.infer<typeof UpdateDefenseSchema>;
