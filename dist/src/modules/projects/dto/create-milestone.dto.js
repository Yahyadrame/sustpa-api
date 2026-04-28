"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateMilestoneSchema = void 0;
const zod_1 = require("zod");
exports.CreateMilestoneSchema = zod_1.z.object({
    title: zod_1.z.string().min(3).max(255),
    description: zod_1.z.string().optional(),
    dueDate: zod_1.z.string().datetime({ message: 'Date invalide' }),
    order: zod_1.z.number().int().positive().default(1),
    isFinal: zod_1.z.boolean().optional().default(false),
});
//# sourceMappingURL=create-milestone.dto.js.map