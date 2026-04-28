import { z } from 'zod';
export declare const UpdateUserSchema: z.ZodObject<{
    firstName: z.ZodOptional<z.ZodString>;
    lastName: z.ZodOptional<z.ZodString>;
    isActive: z.ZodOptional<z.ZodBoolean>;
    role: z.ZodOptional<z.ZodEnum<{
        ADMIN: "ADMIN";
        STUDENT: "STUDENT";
        TEACHER: "TEACHER";
        RESPONSIBLE: "RESPONSIBLE";
        JURY_MEMBER: "JURY_MEMBER";
    }>>;
    avatarUrl: z.ZodOptional<z.ZodString>;
    maxProjects: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    responsibleLevel: z.ZodNullable<z.ZodOptional<z.ZodEnum<{
        LICENCE: "LICENCE";
        MASTER: "MASTER";
        DOCTORAL: "DOCTORAL";
    }>>>;
}, z.core.$strip>;
export type UpdateUserDto = z.infer<typeof UpdateUserSchema>;
