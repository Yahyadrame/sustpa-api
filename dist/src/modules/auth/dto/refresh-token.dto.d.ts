import { z } from 'zod';
export declare const RefreshTokenSchema: z.ZodObject<{
    refreshToken: z.ZodString;
}, z.core.$strip>;
export type RefreshTokenDto = z.infer<typeof RefreshTokenSchema>;
