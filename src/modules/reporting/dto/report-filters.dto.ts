import { z } from 'zod';

export const ReportFiltersSchema = z.object({
  academicYear: z
    .string()
    .regex(/^\d{4}-\d{4}$/)
    .optional(),
  type: z.enum(['PFE', 'MEMOIRE', 'THESE']).optional(),
  status: z
    .enum(['PROPOSITION', 'EN_COURS', 'SOUMIS', 'SOUTENU', 'ARCHIVE'])
    .optional(),
  format: z.enum(['json', 'pdf', 'excel']).default('json'),
});

export type ReportFiltersDto = z.infer<typeof ReportFiltersSchema>;
