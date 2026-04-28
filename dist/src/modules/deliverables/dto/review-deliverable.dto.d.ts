import { z } from 'zod';
export declare const ReviewDeliverableSchema: z.ZodObject<{
    status: z.ZodEnum<{
        APPROVED: "APPROVED";
        REVISION_REQUESTED: "REVISION_REQUESTED";
    }>;
    comment: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ReviewDeliverableDto = z.infer<typeof ReviewDeliverableSchema>;
