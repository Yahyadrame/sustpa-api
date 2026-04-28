"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateDefenseSchema = void 0;
const zod_1 = require("zod");
exports.CreateDefenseSchema = zod_1.z.object({
    projectId: zod_1.z.string().uuid('ID projet invalide'),
    scheduledAt: zod_1.z
        .string()
        .datetime({ message: 'Date/heure invalide' })
        .refine((d) => new Date(d) > new Date(), 'La soutenance doit être dans le futur'),
    room: zod_1.z.string().min(2, 'Salle requise').max(100),
});
//# sourceMappingURL=create-defense.dto.js.map