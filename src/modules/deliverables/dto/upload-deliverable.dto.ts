import { z } from 'zod';

export const UploadDeliverableSchema = z.object({
  milestoneId: z.string().uuid('ID jalon invalide'),
  projectId: z.string().uuid('ID projet invalide'),
  title: z.string().min(3, 'Au moins 3 caractères').max(255),
});

export type UploadDeliverableDto = z.infer<typeof UploadDeliverableSchema>;
