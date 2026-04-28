import { z } from 'zod';

export const CreateProjectSchema = z.object({
  title: z
    .string()
    .min(5, 'Le titre doit contenir au moins 5 caractères')
    .max(255),
  description: z
    .string()
    .min(20, 'La description doit contenir au moins 20 caractères'),
  type: z.enum(['PFE', 'MEMOIRE', 'THESE']),
  academicYear: z.string().regex(/^\d{4}-\d{4}$/, 'Format attendu : 2024-2025'),
});

export type CreateProjectDto = z.infer<typeof CreateProjectSchema>;
