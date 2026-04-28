"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReviewDeliverableSchema = void 0;
const zod_1 = require("zod");
exports.ReviewDeliverableSchema = zod_1.z
    .object({
    status: zod_1.z.enum(['APPROVED', 'REVISION_REQUESTED']),
    comment: zod_1.z.string().max(2000).optional(),
})
    .refine((d) => d.status !== 'REVISION_REQUESTED' ||
    (d.comment && d.comment.length >= 10), {
    message: 'Un commentaire est obligatoire en cas de demande de révision',
    path: ['comment'],
});
//# sourceMappingURL=review-deliverable.dto.js.map