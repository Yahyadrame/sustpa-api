import { z } from 'zod';

// ─── Étape 1 : vérification OTP ──────────────────────────────
export const VerifyOtpSchema = z.object({
  otpCode: z
    .string()
    .length(6, 'Le code doit contenir exactement 6 chiffres')
    .regex(/^\d{6}$/, 'Le code doit être composé de chiffres uniquement'),
});

// ─── Étape 2 : changement de mot de passe ────────────────────
export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Mot de passe actuel requis'),
  newPassword: z
    .string()
    .min(8, 'Au moins 8 caractères')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/,
      'Doit contenir majuscule, minuscule, chiffre et caractère spécial',
    ),
  otpCode: z.string().length(6, 'Le code doit contenir 6 chiffres'),
});

export type VerifyOtpDto = z.infer<typeof VerifyOtpSchema>;
export type ChangePasswordDto = z.infer<typeof ChangePasswordSchema>;
