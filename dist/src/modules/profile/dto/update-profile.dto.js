"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateProfileSchema = void 0;
const zod_1 = require("zod");
exports.UpdateProfileSchema = zod_1.z.object({
    firstName: zod_1.z.string().min(2, 'Au moins 2 caractères').max(100).optional(),
    lastName: zod_1.z.string().min(2, 'Au moins 2 caractères').max(100).optional(),
    level: zod_1.z
        .enum([
        'LICENCE_1',
        'LICENCE_2',
        'LICENCE_3',
        'MASTER_1',
        'MASTER_2',
        'DOCTORAT',
    ])
        .optional(),
    field: zod_1.z.string().max(200).optional(),
    promotion: zod_1.z.string().max(50).optional(),
    grade: zod_1.z
        .enum(['ASSISTANT', 'MAITRE_ASSISTANT', 'MAITRE_CONFERENCES', 'PROFESSEUR'])
        .optional(),
    specialty: zod_1.z.string().max(200).optional(),
    department: zod_1.z.string().max(200).optional(),
    maxProjects: zod_1.z.string().regex(/^\d+$/, 'Nombre entier requis').optional(),
});
//# sourceMappingURL=update-profile.dto.js.map