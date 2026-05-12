"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChangePasswordSchema = exports.VerifyOtpSchema = void 0;
const zod_1 = require("zod");
exports.VerifyOtpSchema = zod_1.z.object({
    otpCode: zod_1.z
        .string()
        .length(6, 'Le code doit contenir exactement 6 chiffres')
        .regex(/^\d{6}$/, 'Le code doit être composé de chiffres uniquement'),
});
exports.ChangePasswordSchema = zod_1.z.object({
    currentPassword: zod_1.z.string().min(1, 'Mot de passe actuel requis'),
    newPassword: zod_1.z
        .string()
        .min(8, 'Au moins 8 caractères')
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/, 'Doit contenir majuscule, minuscule, chiffre et caractère spécial'),
    otpCode: zod_1.z.string().length(6, 'Le code doit contenir 6 chiffres'),
});
//# sourceMappingURL=change-password.dto.js.map