import { z } from 'zod';
export declare const ApplySubjectSchema: z.ZodObject<{
    subjectId: z.ZodString;
    message: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ApplySubjectDto = z.infer<typeof ApplySubjectSchema>;
