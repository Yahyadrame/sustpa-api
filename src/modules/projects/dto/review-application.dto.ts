import { z } from 'zod';

export const ReviewApplicationSchema = z
  .object({
    status: z.enum(['ACCEPTED', 'REJECTED']),
    message: z.string().min(5, 'Un message est requis').optional(),
  })
  .refine(
    (d) => d.status !== 'REJECTED' || (d.message && d.message.length >= 5),
    { message: 'Un motif est obligatoire en cas de refus', path: ['message'] },
  );

export type ReviewApplicationDto = z.infer<typeof ReviewApplicationSchema>;
