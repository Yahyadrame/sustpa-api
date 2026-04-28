import { z } from 'zod';

export const BulkActionSchema = z
  .object({
    userIds: z
      .array(z.string().uuid())
      .min(1, 'Sélectionnez au moins un utilisateur'),
    action: z.enum(['ACTIVATE', 'DEACTIVATE', 'EXPORT_CSV', 'SEND_EMAIL']),
    // Pour SEND_EMAIL
    subject: z.string().min(3).max(255).optional(),
    message: z.string().min(10).optional(),
  })
  .refine((d) => d.action !== 'SEND_EMAIL' || (d.subject && d.message), {
    message: "Sujet et message requis pour l'envoi d'email",
    path: ['subject'],
  });

export type BulkActionDto = z.infer<typeof BulkActionSchema>;
