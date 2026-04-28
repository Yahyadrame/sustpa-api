import { UsersService } from './users.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    createUser(user: JwtPayload, body: unknown): Promise<{
        [x: string]: unknown;
    }>;
    findAllUsers(user: JwtPayload, search?: string): Promise<{
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        role: "ADMIN" | "STUDENT" | "TEACHER" | "RESPONSIBLE" | "JURY_MEMBER";
        isActive: boolean;
        isFirstLogin: boolean;
        avatarUrl: string | null;
        createdAt: Date;
    }[]>;
    findTeachers(user: JwtPayload): Promise<{
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        role: "ADMIN" | "STUDENT" | "TEACHER" | "RESPONSIBLE" | "JURY_MEMBER";
        grade: "ASSISTANT" | "MAITRE_ASSISTANT" | "MAITRE_CONF" | "PROFESSEUR" | null;
        specialty: string | null;
        department: string | null;
        maxProjects: string | null;
        responsibleLevel: "LICENCE" | "MASTER" | "DOCTORAL" | null;
    }[]>;
    getMe(user: JwtPayload): Promise<{
        studentProfile: {
            id: string;
            userId: string;
            matricule: string;
            level: "LICENCE_1" | "LICENCE_2" | "LICENCE_3" | "MASTER_1" | "MASTER_2" | "DOCTORAT";
            field: string;
            promotion: string;
            createdAt: Date;
            updatedAt: Date;
        };
        teacherProfile: {
            id: string;
            userId: string;
            grade: "ASSISTANT" | "MAITRE_ASSISTANT" | "MAITRE_CONF" | "PROFESSEUR";
            specialty: string;
            department: string;
            maxProjects: string;
            responsibleLevel: "LICENCE" | "MASTER" | "DOCTORAL" | null;
            createdAt: Date;
            updatedAt: Date;
        };
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        role: "ADMIN" | "STUDENT" | "TEACHER" | "RESPONSIBLE" | "JURY_MEMBER";
        isActive: boolean;
        isFirstLogin: boolean;
        avatarUrl: string | null;
        createdAt: Date;
    }>;
    findUser(user: JwtPayload, id: string): Promise<{
        studentProfile: {
            id: string;
            userId: string;
            matricule: string;
            level: "LICENCE_1" | "LICENCE_2" | "LICENCE_3" | "MASTER_1" | "MASTER_2" | "DOCTORAT";
            field: string;
            promotion: string;
            createdAt: Date;
            updatedAt: Date;
        };
        teacherProfile: {
            id: string;
            userId: string;
            grade: "ASSISTANT" | "MAITRE_ASSISTANT" | "MAITRE_CONF" | "PROFESSEUR";
            specialty: string;
            department: string;
            maxProjects: string;
            responsibleLevel: "LICENCE" | "MASTER" | "DOCTORAL" | null;
            createdAt: Date;
            updatedAt: Date;
        };
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        role: "ADMIN" | "STUDENT" | "TEACHER" | "RESPONSIBLE" | "JURY_MEMBER";
        isActive: boolean;
        isFirstLogin: boolean;
        avatarUrl: string | null;
        createdAt: Date;
    }>;
    updateUser(user: JwtPayload, id: string, body: unknown): Promise<{
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        role: "ADMIN" | "STUDENT" | "TEACHER" | "RESPONSIBLE" | "JURY_MEMBER";
        isActive: boolean;
    }>;
    changeRole(user: JwtPayload, id: string, body: unknown): Promise<{
        message: string;
    }>;
    forcePasswordReset(user: JwtPayload, id: string): Promise<{
        message: string;
    }>;
}
