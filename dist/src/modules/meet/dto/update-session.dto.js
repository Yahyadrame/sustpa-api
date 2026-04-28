"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateSessionSchema = void 0;
const zod_1 = require("zod");
exports.UpdateSessionSchema = zod_1.z.object({
    title: zod_1.z.string().min(3).max(255).optional(),
    agenda: zod_1.z.string().max(2000).optional(),
    scheduledAt: zod_1.z.string().datetime().optional(),
    durationMin: zod_1.z.number().int().min(15).max(240).optional(),
    report: zod_1.z.string().max(5000).optional(),
    isConfirmed: zod_1.z.boolean().optional(),
});
//# sourceMappingURL=update-session.dto.js.map