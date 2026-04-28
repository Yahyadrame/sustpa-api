import { z } from 'zod';
export declare const SendEmailSchema: z.ZodObject<{
    userIds: z.ZodArray<z.ZodString>;
    subject: z.ZodString;
    message: z.ZodString;
}, z.core.$strip>;
export type SendEmailDto = z.infer<typeof SendEmailSchema>;
