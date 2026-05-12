"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateDefenseSchema = void 0;
const zod_1 = require("zod");
exports.UpdateDefenseSchema = zod_1.z
    .object({
    scheduledAt: zod_1.z
        .string()
        .datetime({ message: 'Date/heure invalide' })
        .optional(),
    room: zod_1.z.string().min(2, 'Salle requise').max(100).optional(),
})
    .refine((data) => data.scheduledAt || data.room, {
    message: 'Au moins un champ (date ou salle) doit être fourni',
    path: ['scheduledAt'],
});
//# sourceMappingURL=update-defense.dto.js.map