"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SendEmailSchema = void 0;
const zod_1 = require("zod");
exports.SendEmailSchema = zod_1.z.object({
    userIds: zod_1.z.array(zod_1.z.string().uuid()).min(1),
    subject: zod_1.z.string().min(3).max(255),
    message: zod_1.z.string().min(10),
});
//# sourceMappingURL=send-email.dto.js.map