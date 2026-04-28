import { z } from 'zod';

export const CreateUserSchema = z
  .object({
    firstName: z.string().min(2).max(100),
    lastName: z.string().min(2).max(100),
    email: z.string().email().toLowerCase(),
    role: z.enum(['STUDENT', 'TEACHER', 'RESPONSIBLE', 'JURY_MEMBER']),

    // ── Profil étudiant ──────────────────────────────────────────────────
    matricule: z.string().min(4).max(50).optional(),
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
    field: z.string().min(2).max(100).optional(),
    promotion: z.string().min(4).max(20).optional(),

    // ── Profil enseignant ────────────────────────────────────────────────
    grade: z
      .enum(['ASSISTANT', 'MAITRE_ASSISTANT', 'MAITRE_CONF', 'PROFESSEUR'])
      .optional(),
    specialty: z.string().min(2).max(150).optional(),
    department: z.string().min(2).max(100).optional(),
    maxProjects: z.coerce.number().min(1).max(20).default(5).optional(),

    // ✅ NOUVEAU — obligatoire si role === RESPONSIBLE
    responsibleLevel: z.enum(['LICENCE', 'MASTER', 'DOCTORAL']).optional(),
  })
  .refine((data) => data.role !== 'RESPONSIBLE' || !!data.responsibleLevel, {
    message:
      'Un responsable doit avoir un niveau supervisé (LICENCE, MASTER ou DOCTORAL)',
    path: ['responsibleLevel'],
  });

export type CreateUserDto = z.infer<typeof CreateUserSchema>;
