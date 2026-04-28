import { z } from 'zod';
export declare const UploadDeliverableSchema: z.ZodObject<{
    milestoneId: z.ZodString;
    projectId: z.ZodString;
    title: z.ZodString;
}, z.core.$strip>;
export type UploadDeliverableDto = z.infer<typeof UploadDeliverableSchema>;
