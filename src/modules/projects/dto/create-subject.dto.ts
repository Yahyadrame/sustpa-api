import { z } from 'zod';

export const CreateSubjectSchema = z.object({
  title: z.string().min(5).max(255),
  description: z.string().min(20),
  type: z.enum(['PFE', 'MEMOIRE', 'THESE']),
  // ✅ NOUVEAU — obligatoire pour les étudiants, ignoré pour les enseignants
  supervisorId: z.string().uuid('ID encadrant invalide').optional(),
});

export type CreateSubjectDto = z.infer<typeof CreateSubjectSchema>;
