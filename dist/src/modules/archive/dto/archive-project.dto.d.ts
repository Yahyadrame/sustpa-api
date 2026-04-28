import { z } from 'zod';
export declare const ArchiveProjectSchema: z.ZodObject<{
    notes: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ArchiveProjectDto = z.infer<typeof ArchiveProjectSchema>;
