import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schemas/index';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { CreateDefenseDto } from './dto/create-defense.dto';
import { UpdateDefenseDto } from './dto/update-defense.dto';
import type { GradeDefenseDto } from './dto/grade-defense.dto';
import type { AssignJuryDto } from './dto/assign-jury.dto';
export declare class DefenseService {
    private readonly db;
    private readonly config;
    private readonly mailer;
    private readonly notifService;
    private readonly notifGateway;
    constructor(db: NodePgDatabase<typeof schema>, config: ConfigService, mailer: MailerService, notifService: NotificationsService, notifGateway: NotificationsGateway);
    private notifyUser;
    createDefense(actor: JwtPayload, dto: CreateDefenseDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        projectId: string;
        scheduledAt: Date | null;
        room: string | null;
        finalGrade: number | null;
        remarks: string | null;
        minutesUrl: string | null;
    }>;
    findAllDefenses(actor: JwtPayload): Promise<{
        project: {
            id: string;
            title: string;
            type: "PFE" | "MEMOIRE" | "THESE";
        } | null;
        jury: {
            id: string;
            teacherId: string;
            juryRole: "PRESIDENT" | "RAPPORTEUR" | "EXAMINATEUR" | "ENCADRANT";
        }[];
        id: string;
        projectId: string;
        room: string | null;
        scheduledAt: Date | null;
        finalGrade: number | null;
        remarks: string | null;
        minutesUrl: string | null;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    findDefenseById(actor: JwtPayload, id: string): Promise<{
        jury: {
            id: string;
            teacherId: string;
            juryRole: "PRESIDENT" | "RAPPORTEUR" | "EXAMINATEUR" | "ENCADRANT";
            grade: number | null;
            comment: string | null;
            teacher: {
                firstName: string;
                lastName: string;
                email: string;
            } | null;
        }[];
        project: {
            id: string;
            title: string;
            description: string;
            type: "PFE" | "MEMOIRE" | "THESE";
            status: "PROPOSITION" | "EN_COURS" | "SOUMIS" | "SOUTENU" | "ARCHIVE";
            studentId: string;
            supervisorId: string | null;
            rejectionReason: string | null;
            academicYear: string;
            createdAt: Date;
            updatedAt: Date;
        };
        canManagePV: boolean;
        id: string;
        projectId: string;
        room: string | null;
        scheduledAt: Date | null;
        finalGrade: number | null;
        remarks: string | null;
        minutesUrl: string | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    private calculatePvPermissions;
    updateDefense(actor: JwtPayload, defenseId: string, dto: UpdateDefenseDto): Promise<{
        id: string;
        projectId: string;
        room: string | null;
        scheduledAt: Date | null;
        finalGrade: number | null;
        remarks: string | null;
        minutesUrl: string | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    assignJury(actor: JwtPayload, defenseId: string, dto: AssignJuryDto): Promise<{
        message: string;
    }>;
    gradeDefense(actor: JwtPayload, defenseId: string, dto: GradeDefenseDto): Promise<{
        message: string;
    }>;
}
