import { z } from 'zod';
export declare const ChangeAvatarSchema: z.ZodObject<{
    avatarUrl: z.ZodString;
}, z.core.$strip>;
export type ChangeAvatarDto = z.infer<typeof ChangeAvatarSchema>;
