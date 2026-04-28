"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChangeAvatarSchema = void 0;
const zod_1 = require("zod");
exports.ChangeAvatarSchema = zod_1.z.object({
    avatarUrl: zod_1.z.string().url('URL invalide'),
});
//# sourceMappingURL=change-avatar.dto.js.map