import { z } from 'zod';

export const UpdateUserSchema = z
  .object({
    firstName: z.string().min(2).max(100).optional(),
    lastName: z.string().min(2).max(100).optional(),
    isActive: z.boolean().optional(),
    role: z
      .enum(['STUDENT', 'TEACHER', 'RESPONSIBLE', 'JURY_MEMBER', 'ADMIN'])
      .optional(),
    avatarUrl: z.string().url().optional(),
    maxProjects: z.coerce.number().min(1).max(20).optional(),

    // ✅ NOUVEAU — mise à jour du niveau supervisé
    responsibleLevel: z
      .enum(['LICENCE', 'MASTER', 'DOCTORAL'])
      .optional()
      .nullable(),
  })
  .refine((data) => data.role !== 'RESPONSIBLE' || !!data.responsibleLevel, {
    message:
      'Un responsable doit avoir un niveau supervisé (LICENCE, MASTER ou DOCTORAL)',
    path: ['responsibleLevel'],
  });

export type UpdateUserDto = z.infer<typeof UpdateUserSchema>;
