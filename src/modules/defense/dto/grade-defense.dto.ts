import { z } from 'zod';

export const GradeDefenseSchema = z.object({
  grade: z.number().min(0, 'Note minimale : 0').max(20, 'Note maximale : 20'),
  remarks: z.string().max(2000).optional(),
  comment: z.string().max(1000).optional(),
});

export type GradeDefenseDto = z.infer<typeof GradeDefenseSchema>;
