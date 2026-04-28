"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplySubjectSchema = void 0;
const zod_1 = require("zod");
exports.ApplySubjectSchema = zod_1.z.object({
    subjectId: zod_1.z.string().uuid('ID sujet invalide'),
    message: zod_1.z.string().max(500).optional(),
});
//# sourceMappingURL=apply-subject.dto.js.map