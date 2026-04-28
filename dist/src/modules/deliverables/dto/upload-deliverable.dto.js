"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UploadDeliverableSchema = void 0;
const zod_1 = require("zod");
exports.UploadDeliverableSchema = zod_1.z.object({
    milestoneId: zod_1.z.string().uuid('ID jalon invalide'),
    projectId: zod_1.z.string().uuid('ID projet invalide'),
    title: zod_1.z.string().min(3, 'Au moins 3 caractères').max(255),
});
//# sourceMappingURL=upload-deliverable.dto.js.map