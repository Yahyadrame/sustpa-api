import { z } from 'zod';
export declare const UpdateDefenseSchema: z.ZodObject<{
    scheduledAt: z.ZodOptional<z.ZodString>;
    room: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type UpdateDefenseDto = z.infer<typeof UpdateDefenseSchema>;
