"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReviewApplicationSchema = void 0;
const zod_1 = require("zod");
exports.ReviewApplicationSchema = zod_1.z
    .object({
    status: zod_1.z.enum(['ACCEPTED', 'REJECTED']),
    message: zod_1.z.string().min(5, 'Un message est requis').optional(),
})
    .refine((d) => d.status !== 'REJECTED' || (d.message && d.message.length >= 5), { message: 'Un motif est obligatoire en cas de refus', path: ['message'] });
//# sourceMappingURL=review-application.dto.js.map