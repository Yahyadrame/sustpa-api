import { ReportingService } from './reporting.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export declare class ReportingController {
    private readonly reportingService;
    constructor(reportingService: ReportingService);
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
