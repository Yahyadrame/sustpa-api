import { z } from 'zod';
export declare const BulkActionSchema: z.ZodObject<{
    userIds: z.ZodArray<z.ZodString>;
    action: z.ZodEnum<{
        ACTIVATE: "ACTIVATE";
        DEACTIVATE: "DEACTIVATE";
        EXPORT_CSV: "EXPORT_CSV";
        SEND_EMAIL: "SEND_EMAIL";
    }>;
    subject: z.ZodOptional<z.ZodString>;
    message: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type BulkActionDto = z.infer<typeof BulkActionSchema>;
