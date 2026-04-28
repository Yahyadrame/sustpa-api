"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BulkActionSchema = void 0;
const zod_1 = require("zod");
exports.BulkActionSchema = zod_1.z
    .object({
    userIds: zod_1.z
        .array(zod_1.z.string().uuid())
        .min(1, 'Sélectionnez au moins un utilisateur'),
    action: zod_1.z.enum(['ACTIVATE', 'DEACTIVATE', 'EXPORT_CSV', 'SEND_EMAIL']),
    subject: zod_1.z.string().min(3).max(255).optional(),
    message: zod_1.z.string().min(10).optional(),
})
    .refine((d) => d.action !== 'SEND_EMAIL' || (d.subject && d.message), {
    message: "Sujet et message requis pour l'envoi d'email",
    path: ['subject'],
});
//# sourceMappingURL=bulk-action.dto.js.map