"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateSessionSchema = void 0;
const zod_1 = require("zod");
exports.CreateSessionSchema = zod_1.z.object({
    projectId: zod_1.z.string().uuid('ID projet invalide'),
    studentId: zod_1.z.string().uuid('ID étudiant invalide'),
    title: zod_1.z.string().min(3, 'Au moins 3 caractères').max(255),
    agenda: zod_1.z.string().max(2000).optional(),
    scheduledAt: zod_1.z
        .string()
        .datetime({ message: 'Date/heure invalide' })
        .refine((d) => new Date(d) > new Date(), 'La session doit être planifiée dans le futur'),
    durationMin: zod_1.z
        .number()
        .int()
        .min(15, 'Durée minimale : 15 minutes')
        .max(240, 'Durée maximale : 4 heures')
        .default(60),
});
//# sourceMappingURL=create-session.dto.js.map