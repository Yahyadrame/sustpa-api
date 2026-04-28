"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GradeDefenseSchema = void 0;
const zod_1 = require("zod");
exports.GradeDefenseSchema = zod_1.z.object({
    grade: zod_1.z.number().min(0, 'Note minimale : 0').max(20, 'Note maximale : 20'),
    remarks: zod_1.z.string().max(2000).optional(),
    comment: zod_1.z.string().max(1000).optional(),
});
//# sourceMappingURL=grade-defense.dto.js.map