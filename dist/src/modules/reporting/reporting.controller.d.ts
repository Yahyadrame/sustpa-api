import { StreamableFile } from '@nestjs/common';
import { ReportingService } from './reporting.service';
import { PVGeneratorService } from './pv-generator.service';
import { PDFGeneratorService } from './pdf-generator.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { GeneratePvDto } from './dto/generate-pv.dto';
export declare class ReportingController {
    private readonly reportingService;
    private readonly pvGeneratorService;
    private readonly pdfGeneratorService;
    constructor(reportingService: ReportingService, pvGeneratorService: PVGeneratorService, pdfGeneratorService: PDFGeneratorService);
    generateDynamicPV(defenseId: string, dto: GeneratePvDto, res: any): Promise<StreamableFile>;
    getPVData(defenseId: string): Promise<{
        institution: {
            name: string;
            department: string;
        };
        student: {
            fullName: string;
            matricule: string;
            specialization: string;
        };
        project: {
            title: string;
            supervisor: string;
        };
        defense: {
            date: Date | null;
            room: string | null;
            grade: number | null;
            mention: string;
        };
        jury: {
            president: string;
            rapporteurs: string[];
            examinateurs: string[];
            encadrant: string;
        };
    }>;
    getGlobalStats(user: JwtPayload): Promise<{
        overview: {
            totalProjects: number;
            totalStudents: number;
            totalTeachers: number;
            totalDeliveries: number;
            totalSessions: number;
            totalDefenses: number;
            validationRate: number;
        };
        byStatus: {
            status: string;
            count: number;
        }[];
        byType: {
            type: string;
            count: number;
        }[];
        deliverables: {
            status: string;
            count: number;
        }[];
    }>;
    getTeacherStats(user: JwtPayload): Promise<{
        totalProjects: number;
        projectsByStatus: {
            EN_COURS: number;
            SOUMIS: number;
            SOUTENU: number;
        };
        pendingDeliverables: number;
        totalSessions: number;
        recentProjects: {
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
        }[];
    }>;
    getStudentStats(user: JwtPayload): Promise<{
        activeProject: {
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
        } | undefined;
        totalProjects: number;
        totalDeliverables: number;
        deliverablesByStatus: {
            PENDING: number;
            APPROVED: number;
            REVISION_REQUESTED: number;
        };
        milestoneProgress: {
            total: number;
            completed: number;
            overdue: number;
        };
        upcomingSessions: {
            id: string;
            projectId: string;
            supervisorId: string;
            studentId: string;
            title: string;
            agenda: string | null;
            meetingLink: string;
            scheduledAt: Date;
            durationMin: number;
            isConfirmed: boolean;
            report: string | null;
            archivedAt: Date | null;
            createdAt: Date;
            updatedAt: Date;
        }[];
        recentDeliverables: {
            id: string;
            milestoneId: string;
            projectId: string;
            studentId: string;
            title: string;
            version: number;
            fileUrl: string;
            filePublicId: string;
            fileSize: number;
            mimeType: string;
            status: "PENDING" | "APPROVED" | "REVISION_REQUESTED";
            createdAt: Date;
            updatedAt: Date;
        }[];
    }>;
    exportProjects(user: JwtPayload, query: unknown): Promise<{
        id: string;
        title: string;
        type: "PFE" | "MEMOIRE" | "THESE";
        status: "PROPOSITION" | "EN_COURS" | "SOUMIS" | "SOUTENU" | "ARCHIVE";
        academicYear: string;
        createdAt: Date;
        studentFirstName: string | null;
        studentLastName: string | null;
        studentEmail: string | null;
    }[]>;
}
