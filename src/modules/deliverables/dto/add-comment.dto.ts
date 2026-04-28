import { z } from 'zod';

export const AddCommentSchema = z.object({
  comment: z.string().min(2, 'Au moins 2 caractères').max(2000),
});

export type AddCommentDto = z.infer<typeof AddCommentSchema>;
