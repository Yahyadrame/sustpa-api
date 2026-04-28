import { z } from 'zod';

export const UpdateProfileSchema = z.object({
  firstName: z.string().min(2, 'Au moins 2 caractères').max(100).optional(),
  lastName: z.string().min(2, 'Au moins 2 caractères').max(100).optional(),
  // Profil étudiant
  level: z
    .enum([
      'LICENCE_1',
      'LICENCE_2',
      'LICENCE_3',
      'MASTER_1',
      'MASTER_2',
      'DOCTORAT',
    ])
    .optional(),
  field: z.string().max(200).optional(),
  promotion: z.string().max(50).optional(),
  // Profil enseignant
  grade: z
    .enum(['ASSISTANT', 'MAITRE_ASSISTANT', 'MAITRE_CONFERENCES', 'PROFESSEUR'])
    .optional(),
  specialty: z.string().max(200).optional(),
  department: z.string().max(200).optional(),
  maxProjects: z.string().regex(/^\d+$/, 'Nombre entier requis').optional(),
});

export type UpdateProfileDto = z.infer<typeof UpdateProfileSchema>;
