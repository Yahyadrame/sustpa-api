import { z } from 'zod';
export declare const CreateDefenseSchema: z.ZodObject<{
    projectId: z.ZodString;
    scheduledAt: z.ZodString;
    room: z.ZodString;
}, z.core.$strip>;
export type CreateDefenseDto = z.infer<typeof CreateDefenseSchema>;
