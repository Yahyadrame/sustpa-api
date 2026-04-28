"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoginSchema = void 0;
const zod_1 = require("zod");
exports.LoginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Email invalide').toLowerCase(),
    password: zod_1.z.string().min(1, 'Le mot de passe est requis'),
});
//# sourceMappingURL=login.dto.js.map