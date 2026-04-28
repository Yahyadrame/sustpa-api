import { MailerService } from '@nestjs-modules/mailer';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schemas/index';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { CreateUserDto } from './dto/create-user.dto';
import type { UpdateUserDto } from './dto/update-user.dto';
export declare class UsersService {
    private readonly db;
    private readonly mailer;
    constructor(db: NodePgDatabase<typeof schema>, mailer: MailerService);
    private audit;
    createUser(actor: JwtPayload, dto: CreateUserDto): Promise<{
        [x: string]: unknown;
    }>;
    findAllUsers(actor: JwtPayload, search?: string): Promise<{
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
    findUserById(actor: JwtPayload, id: string): Promise<{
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
    updateUser(actor: JwtPayload, id: string, dto: UpdateUserDto): Promise<{
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        role: "ADMIN" | "STUDENT" | "TEACHER" | "RESPONSIBLE" | "JURY_MEMBER";
        isActive: boolean;
    }>;
    findTeachers(actor: JwtPayload): Promise<{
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
    changeUserRole(actor: JwtPayload, userId: string, role: string, responsibleLevel?: string): Promise<{
        message: string;
    }>;
    forcePasswordReset(actor: JwtPayload, userId: string): Promise<{
        message: string;
    }>;
}
