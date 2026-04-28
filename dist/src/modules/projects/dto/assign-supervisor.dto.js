"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssignSupervisorSchema = void 0;
const zod_1 = require("zod");
exports.AssignSupervisorSchema = zod_1.z.object({
    supervisorId: zod_1.z.string().uuid('ID superviseur invalide'),
});
//# sourceMappingURL=assign-supervisor.dto.js.map