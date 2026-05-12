import { z } from 'zod';
export declare const VerifyOtpSchema: z.ZodObject<{
    otpCode: z.ZodString;
}, z.core.$strip>;
export declare const ChangePasswordSchema: z.ZodObject<{
    currentPassword: z.ZodString;
    newPassword: z.ZodString;
    otpCode: z.ZodString;
}, z.core.$strip>;
export type VerifyOtpDto = z.infer<typeof VerifyOtpSchema>;
export type ChangePasswordDto = z.infer<typeof ChangePasswordSchema>;
