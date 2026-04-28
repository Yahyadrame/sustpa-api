import { z } from 'zod';

export const ReviewDeliverableSchema = z
  .object({
    status: z.enum(['APPROVED', 'REVISION_REQUESTED']),
    comment: z.string().max(2000).optional(),
  })
  .refine(
    (d) =>
      d.status !== 'REVISION_REQUESTED' ||
      (d.comment && d.comment.length >= 10),
    {
      message: 'Un commentaire est obligatoire en cas de demande de révision',
      path: ['comment'],
    },
  );

export type ReviewDeliverableDto = z.infer<typeof ReviewDeliverableSchema>;
