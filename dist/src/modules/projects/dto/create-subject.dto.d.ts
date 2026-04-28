import { z } from 'zod';
export declare const CreateSubjectSchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodString;
    type: z.ZodEnum<{
        PFE: "PFE";
        MEMOIRE: "MEMOIRE";
        THESE: "THESE";
    }>;
    supervisorId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type CreateSubjectDto = z.infer<typeof CreateSubjectSchema>;
