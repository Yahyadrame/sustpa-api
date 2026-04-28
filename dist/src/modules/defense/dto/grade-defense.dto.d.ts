import { z } from 'zod';
export declare const GradeDefenseSchema: z.ZodObject<{
    grade: z.ZodNumber;
    remarks: z.ZodOptional<z.ZodString>;
    comment: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type GradeDefenseDto = z.infer<typeof GradeDefenseSchema>;
