"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateUserSchema = void 0;
const zod_1 = require("zod");
exports.UpdateUserSchema = zod_1.z
    .object({
    firstName: zod_1.z.string().min(2).max(100).optional(),
    lastName: zod_1.z.string().min(2).max(100).optional(),
    isActive: zod_1.z.boolean().optional(),
    role: zod_1.z
        .enum(['STUDENT', 'TEACHER', 'RESPONSIBLE', 'JURY_MEMBER', 'ADMIN'])
        .optional(),
    avatarUrl: zod_1.z.string().url().optional(),
    maxProjects: zod_1.z.coerce.number().min(1).max(20).optional(),
    responsibleLevel: zod_1.z
        .enum(['LICENCE', 'MASTER', 'DOCTORAL'])
        .optional()
        .nullable(),
})
    .refine((data) => data.role !== 'RESPONSIBLE' || !!data.responsibleLevel, {
    message: 'Un responsable doit avoir un niveau supervisé (LICENCE, MASTER ou DOCTORAL)',
    path: ['responsibleLevel'],
});
//# sourceMappingURL=update-user.dto.js.map