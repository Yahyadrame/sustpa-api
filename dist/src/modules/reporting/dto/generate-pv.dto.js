"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeneratePvDtoSchema = exports.AppreciationSchema = void 0;
const zod_1 = require("zod");
exports.AppreciationSchema = zod_1.z.object({
    label: zod_1.z.string(),
    value: zod_1.z.string(),
});
exports.GeneratePvDtoSchema = zod_1.z.object({
    projectType: zod_1.z.enum(['PFE', 'MEMOIRE', 'THESE']),
    manualFields: zod_1.z.object({
        resume: zod_1.z.string().optional(),
        deroulement: zod_1.z.string().optional(),
        observations: zod_1.z.string().optional(),
        recommandations: zod_1.z.string().optional(),
        commentairesDecision: zod_1.z.string().optional(),
        appreciations: zod_1.z.array(exports.AppreciationSchema).optional(),
    }),
    theseSpecific: zod_1.z
        .object({
        mentionThese: zod_1.z.enum([
            'HONORABLE',
            'TRES_HONORABLE',
            'TRES_HONORABLE_FELICITATIONS',
            'AJOURNEE',
        ]),
    })
        .optional(),
});
//# sourceMappingURL=generate-pv.dto.js.map