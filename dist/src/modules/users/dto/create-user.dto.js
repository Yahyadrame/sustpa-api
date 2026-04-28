"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateUserSchema = void 0;
const zod_1 = require("zod");
exports.CreateUserSchema = zod_1.z
    .object({
    firstName: zod_1.z.string().min(2).max(100),
    lastName: zod_1.z.string().min(2).max(100),
    email: zod_1.z.string().email().toLowerCase(),
    role: zod_1.z.enum(['STUDENT', 'TEACHER', 'RESPONSIBLE', 'JURY_MEMBER']),
    matricule: zod_1.z.string().min(4).max(50).optional(),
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
    field: zod_1.z.string().min(2).max(100).optional(),
    promotion: zod_1.z.string().min(4).max(20).optional(),
    grade: zod_1.z
        .enum(['ASSISTANT', 'MAITRE_ASSISTANT', 'MAITRE_CONF', 'PROFESSEUR'])
        .optional(),
    specialty: zod_1.z.string().min(2).max(150).optional(),
    department: zod_1.z.string().min(2).max(100).optional(),
    maxProjects: zod_1.z.coerce.number().min(1).max(20).default(5).optional(),
    responsibleLevel: zod_1.z.enum(['LICENCE', 'MASTER', 'DOCTORAL']).optional(),
})
    .refine((data) => data.role !== 'RESPONSIBLE' || !!data.responsibleLevel, {
    message: 'Un responsable doit avoir un niveau supervisé (LICENCE, MASTER ou DOCTORAL)',
    path: ['responsibleLevel'],
});
//# sourceMappingURL=create-user.dto.js.map