"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResetPasswordSchema = exports.ForgotPasswordSchema = void 0;
const zod_1 = require("zod");
exports.ForgotPasswordSchema = zod_1.z.object({
    email: zod_1.z.string().email('Email invalide').toLowerCase(),
});
exports.ResetPasswordSchema = zod_1.z.object({
    token: zod_1.z.string().min(1, 'Token requis'),
    password: zod_1.z
        .string()
        .min(8)
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/),
});
//# sourceMappingURL=reset-password.dto.js.map