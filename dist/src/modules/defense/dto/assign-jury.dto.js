"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssignJurySchema = exports.AssignJuryMemberSchema = exports.JuryRoleValues = void 0;
const zod_1 = require("zod");
exports.JuryRoleValues = [
    'PRESIDENT',
    'RAPPORTEUR',
    'EXAMINATEUR',
    'ENCADRANT',
];
exports.AssignJuryMemberSchema = zod_1.z.object({
    teacherId: zod_1.z.string().uuid('ID enseignant invalide'),
    juryRole: zod_1.z.enum(exports.JuryRoleValues, {
        message: `Rôle invalide. Valeurs acceptées : ${exports.JuryRoleValues.join(', ')}`,
    }),
});
exports.AssignJurySchema = zod_1.z.object({
    members: zod_1.z
        .array(exports.AssignJuryMemberSchema)
        .min(1, 'Au moins 1 membre de jury requis')
        .max(5, "Maximum 5 membres explicites (l'encadrant est ajouté automatiquement)"),
});
//# sourceMappingURL=assign-jury.dto.js.map