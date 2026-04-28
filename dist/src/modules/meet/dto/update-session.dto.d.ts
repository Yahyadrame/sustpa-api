import { z } from 'zod';
export declare const UpdateSessionSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    agenda: z.ZodOptional<z.ZodString>;
    scheduledAt: z.ZodOptional<z.ZodString>;
    durationMin: z.ZodOptional<z.ZodNumber>;
    report: z.ZodOptional<z.ZodString>;
    isConfirmed: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export type UpdateSessionDto = z.infer<typeof UpdateSessionSchema>;
