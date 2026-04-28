import { z } from 'zod';
export declare const CreateUserSchema: z.ZodObject<{
    firstName: z.ZodString;
    lastName: z.ZodString;
    email: z.ZodString;
    role: z.ZodEnum<{
        STUDENT: "STUDENT";
        TEACHER: "TEACHER";
        RESPONSIBLE: "RESPONSIBLE";
        JURY_MEMBER: "JURY_MEMBER";
    }>;
    matricule: z.ZodOptional<z.ZodString>;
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
        MAITRE_CONF: "MAITRE_CONF";
        PROFESSEUR: "PROFESSEUR";
    }>>;
    specialty: z.ZodOptional<z.ZodString>;
    department: z.ZodOptional<z.ZodString>;
    maxProjects: z.ZodOptional<z.ZodDefault<z.ZodCoercedNumber<unknown>>>;
    responsibleLevel: z.ZodOptional<z.ZodEnum<{
        LICENCE: "LICENCE";
        MASTER: "MASTER";
        DOCTORAL: "DOCTORAL";
    }>>;
}, z.core.$strip>;
export type CreateUserDto = z.infer<typeof CreateUserSchema>;
