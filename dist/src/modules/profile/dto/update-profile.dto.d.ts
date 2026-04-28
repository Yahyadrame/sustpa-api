import { z } from 'zod';
export declare const UpdateProfileSchema: z.ZodObject<{
    firstName: z.ZodOptional<z.ZodString>;
    lastName: z.ZodOptional<z.ZodString>;
    level: z.ZodOptional<z.ZodEnum<{
        LICENCE_1: "LICENCE_1";
        LICENCE_2: "LICENCE_2";
        LICENCE_3: "LICENCE_3";
        MASTER_1: "MASTER_1";
        MASTER_2: "MASTER_2";
        DOCTORAT: "DOCTORAT";
    }>>;
    field: z.ZodOptional<z.ZodString>;
    promotion: z.ZodOptional<z.ZodString>;
    grade: z.ZodOptional<z.ZodEnum<{
        ASSISTANT: "ASSISTANT";
        MAITRE_ASSISTANT: "MAITRE_ASSISTANT";
        PROFESSEUR: "PROFESSEUR";
        MAITRE_CONFERENCES: "MAITRE_CONFERENCES";
    }>>;
    specialty: z.ZodOptional<z.ZodString>;
    department: z.ZodOptional<z.ZodString>;
    maxProjects: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type UpdateProfileDto = z.infer<typeof UpdateProfileSchema>;
