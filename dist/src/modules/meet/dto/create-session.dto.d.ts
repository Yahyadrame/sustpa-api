import { z } from 'zod';
export declare const CreateSessionSchema: z.ZodObject<{
    projectId: z.ZodString;
    studentId: z.ZodString;
    title: z.ZodString;
    agenda: z.ZodOptional<z.ZodString>;
    scheduledAt: z.ZodString;
    durationMin: z.ZodDefault<z.ZodNumber>;
}, z.core.$strip>;
export type CreateSessionDto = z.infer<typeof CreateSessionSchema>;
