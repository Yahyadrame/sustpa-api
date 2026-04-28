import { z } from 'zod';
export declare const UpdateProjectSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
    type: z.ZodOptional<z.ZodEnum<{
        PFE: "PFE";
        MEMOIRE: "MEMOIRE";
        THESE: "THESE";
    }>>;
    rejectionReason: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type UpdateProjectDto = z.infer<typeof UpdateProjectSchema>;
