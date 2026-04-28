"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportFiltersSchema = void 0;
const zod_1 = require("zod");
exports.ReportFiltersSchema = zod_1.z.object({
    academicYear: zod_1.z
        .string()
        .regex(/^\d{4}-\d{4}$/)
        .optional(),
    type: zod_1.z.enum(['PFE', 'MEMOIRE', 'THESE']).optional(),
    status: zod_1.z
        .enum(['PROPOSITION', 'EN_COURS', 'SOUMIS', 'SOUTENU', 'ARCHIVE'])
        .optional(),
    format: zod_1.z.enum(['json', 'pdf', 'excel']).default('json'),
});
//# sourceMappingURL=report-filters.dto.js.map