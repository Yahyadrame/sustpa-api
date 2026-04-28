import { z } from 'zod';
export declare const CreateMilestoneSchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    dueDate: z.ZodString;
    order: z.ZodDefault<z.ZodNumber>;
    isFinal: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, z.core.$strip>;
export type CreateMilestoneDto = z.infer<typeof CreateMilestoneSchema>;
