import { DefenseService } from './defense.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export declare class DefenseController {
    private readonly defenseService;
    constructor(defenseService: DefenseService);
    createDefense(user: JwtPayload, body: unknown): Promise<{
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
    findAll(user: JwtPayload): Promise<{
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
    findOne(user: JwtPayload, id: string): Promise<{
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
    updateDefense(user: JwtPayload, id: string, body: unknown): Promise<{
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
    assignJury(user: JwtPayload, id: string, body: unknown): Promise<{
        message: string;
    }>;
    gradeDefense(user: JwtPayload, id: string, body: unknown): Promise<{
        message: string;
    }>;
}
