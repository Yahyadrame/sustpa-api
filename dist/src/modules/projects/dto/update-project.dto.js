"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateProjectSchema = void 0;
const zod_1 = require("zod");
exports.UpdateProjectSchema = zod_1.z.object({
    title: zod_1.z.string().min(5).max(255).optional(),
    description: zod_1.z.string().min(20).optional(),
    type: zod_1.z.enum(['PFE', 'MEMOIRE', 'THESE']).optional(),
    rejectionReason: zod_1.z.string().min(10).optional(),
});
//# sourceMappingURL=update-project.dto.js.map