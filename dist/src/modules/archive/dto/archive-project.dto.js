"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ArchiveProjectSchema = void 0;
const zod_1 = require("zod");
exports.ArchiveProjectSchema = zod_1.z.object({
    notes: zod_1.z.string().max(1000).optional(),
});
//# sourceMappingURL=archive-project.dto.js.map