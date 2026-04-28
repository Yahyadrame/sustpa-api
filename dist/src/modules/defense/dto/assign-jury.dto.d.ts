import { z } from 'zod';
export declare const JuryRoleValues: readonly ["PRESIDENT", "RAPPORTEUR", "EXAMINATEUR", "ENCADRANT"];
export type JuryRole = (typeof JuryRoleValues)[number];
export declare const AssignJuryMemberSchema: z.ZodObject<{
    teacherId: z.ZodString;
    juryRole: z.ZodEnum<{
        PRESIDENT: "PRESIDENT";
        RAPPORTEUR: "RAPPORTEUR";
        EXAMINATEUR: "EXAMINATEUR";
        ENCADRANT: "ENCADRANT";
    }>;
}, z.core.$strip>;
export declare const AssignJurySchema: z.ZodObject<{
    members: z.ZodArray<z.ZodObject<{
        teacherId: z.ZodString;
        juryRole: z.ZodEnum<{
            PRESIDENT: "PRESIDENT";
            RAPPORTEUR: "RAPPORTEUR";
            EXAMINATEUR: "EXAMINATEUR";
            ENCADRANT: "ENCADRANT";
        }>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type AssignJuryDto = z.infer<typeof AssignJurySchema>;
