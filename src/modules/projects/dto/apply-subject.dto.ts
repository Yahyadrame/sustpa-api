import { z } from 'zod';

export const ApplySubjectSchema = z.object({
  subjectId: z.string().uuid('ID sujet invalide'),
  message: z.string().max(500).optional(),
});

export type ApplySubjectDto = z.infer<typeof ApplySubjectSchema>;
