import { z } from 'zod';
export declare const AssignSupervisorSchema: z.ZodObject<{
    supervisorId: z.ZodString;
}, z.core.$strip>;
export type AssignSupervisorDto = z.infer<typeof AssignSupervisorSchema>;
