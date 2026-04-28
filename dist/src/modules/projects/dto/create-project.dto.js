"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateProjectSchema = void 0;
const zod_1 = require("zod");
exports.CreateProjectSchema = zod_1.z.object({
    title: zod_1.z
        .string()
        .min(5, 'Le titre doit contenir au moins 5 caractères')
        .max(255),
    description: zod_1.z
        .string()
        .min(20, 'La description doit contenir au moins 20 caractères'),
    type: zod_1.z.enum(['PFE', 'MEMOIRE', 'THESE']),
    academicYear: zod_1.z.string().regex(/^\d{4}-\d{4}$/, 'Format attendu : 2024-2025'),
});
//# sourceMappingURL=create-project.dto.js.map