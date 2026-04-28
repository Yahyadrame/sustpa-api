import { z } from 'zod';
export declare const AddCommentSchema: z.ZodObject<{
    comment: z.ZodString;
}, z.core.$strip>;
export type AddCommentDto = z.infer<typeof AddCommentSchema>;
