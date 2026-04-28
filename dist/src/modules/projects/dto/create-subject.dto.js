"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateSubjectSchema = void 0;
const zod_1 = require("zod");
exports.CreateSubjectSchema = zod_1.z.object({
    title: zod_1.z.string().min(5).max(255),
    description: zod_1.z.string().min(20),
    type: zod_1.z.enum(['PFE', 'MEMOIRE', 'THESE']),
    supervisorId: zod_1.z.string().uuid('ID encadrant invalide').optional(),
});
//# sourceMappingURL=create-subject.dto.js.map