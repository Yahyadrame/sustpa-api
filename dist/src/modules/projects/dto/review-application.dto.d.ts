import { z } from 'zod';
export declare const ReviewApplicationSchema: z.ZodObject<{
    status: z.ZodEnum<{
        ACCEPTED: "ACCEPTED";
        REJECTED: "REJECTED";
    }>;
    message: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ReviewApplicationDto = z.infer<typeof ReviewApplicationSchema>;
