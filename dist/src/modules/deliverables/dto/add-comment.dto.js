"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddCommentSchema = void 0;
const zod_1 = require("zod");
exports.AddCommentSchema = zod_1.z.object({
    comment: zod_1.z.string().min(2, 'Au moins 2 caractères').max(2000),
});
//# sourceMappingURL=add-comment.dto.js.map