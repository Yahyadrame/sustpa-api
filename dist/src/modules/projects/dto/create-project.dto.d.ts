import { z } from 'zod';
export declare const CreateProjectSchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodString;
    type: z.ZodEnum<{
        PFE: "PFE";
        MEMOIRE: "MEMOIRE";
        THESE: "THESE";
    }>;
    academicYear: z.ZodString;
}, z.core.$strip>;
export type CreateProjectDto = z.infer<typeof CreateProjectSchema>;
