import { ProjectsService } from './projects.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export declare class ProjectsController {
    private readonly projectsService;
    constructor(projectsService: ProjectsService);
    createSubject(user: JwtPayload, body: unknown): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        title: string;
        type: "PFE" | "MEMOIRE" | "THESE";
        supervisorId: string;
        rejectionReason: string | null;
        proposedByStudentId: string | null;
        validationStatus: "REJECTED" | "PENDING_VALIDATION" | "VALIDATED" | "CLOSED";
        isAvailable: boolean;
    }>;
    findAllSubjects(user: JwtPayload): Promise<{
        id: string;
        supervisorId: string;
        proposedByStudentId: string | null;
        title: string;
        description: string;
        type: "PFE" | "MEMOIRE" | "THESE";
        validationStatus: "REJECTED" | "PENDING_VALIDATION" | "VALIDATED" | "CLOSED";
        rejectionReason: string | null;
        isAvailable: boolean;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    findPendingSubjects(user: JwtPayload): Promise<{
        subject: {
            id: string;
            supervisorId: string;
            proposedByStudentId: string | null;
            title: string;
            description: string;
            type: "PFE" | "MEMOIRE" | "THESE";
            validationStatus: "REJECTED" | "PENDING_VALIDATION" | "VALIDATED" | "CLOSED";
            rejectionReason: string | null;
            isAvailable: boolean;
            createdAt: Date;
            updatedAt: Date;
        };
        proposedBy: {
            id: string;
            firstName: string;
            lastName: string;
            email: string;
        } | null;
    }[]>;
    getMyApplications(user: JwtPayload): Promise<{
        id: string;
        subjectId: string;
        studentId: string;
        message: string | null;
        status: "PENDING" | "ACCEPTED" | "REJECTED";
        createdAt: Date;
    }[]>;
    applyToSubject(user: JwtPayload, body: unknown): Promise<{
        id: string;
        createdAt: Date;
        status: "PENDING" | "ACCEPTED" | "REJECTED";
        studentId: string;
        subjectId: string;
        message: string | null;
    }>;
    reviewApplication(user: JwtPayload, id: string, body: unknown): Promise<{
        message: string;
    }>;
    findSubject(id: string): Promise<{
        supervisor: {
            firstName: string;
            lastName: string;
            email: string;
        } | null;
        applications: {
            id: string;
            subjectId: string;
            studentId: string;
            message: string | null;
            status: "PENDING" | "ACCEPTED" | "REJECTED";
            createdAt: Date;
            student: {
                firstName: string;
                lastName: string;
                email: string;
            } | null;
        }[];
        id: string;
        supervisorId: string;
        proposedByStudentId: string | null;
        title: string;
        description: string;
        type: "PFE" | "MEMOIRE" | "THESE";
        validationStatus: "REJECTED" | "PENDING_VALIDATION" | "VALIDATED" | "CLOSED";
        rejectionReason: string | null;
        isAvailable: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
    deleteSubject(user: JwtPayload, id: string): Promise<{
        message: string;
    }>;
    validateSubject(user: JwtPayload, id: string, body: unknown): Promise<{
        message: string;
    }>;
    createProject(user: JwtPayload, body: unknown): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        title: string;
        type: "PFE" | "MEMOIRE" | "THESE";
        status: "PROPOSITION" | "EN_COURS" | "SOUMIS" | "SOUTENU" | "ARCHIVE";
        studentId: string;
        supervisorId: string | null;
        rejectionReason: string | null;
        academicYear: string;
    }>;
    findAllProjects(user: JwtPayload): Promise<{
        milestones: {
            id: string;
            projectId: string;
            title: string;
            description: string | null;
            dueDate: Date;
            status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE";
            order: number;
            isFinal: boolean;
            createdAt: Date;
            updatedAt: Date;
        }[];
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
    }[] | {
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
        student: {
            id: string;
            firstName: string;
            lastName: string;
            email: string;
        } | null;
    }[]>;
    findProject(user: JwtPayload, id: string): Promise<{
        milestones: {
            id: string;
            projectId: string;
            title: string;
            description: string | null;
            dueDate: Date;
            status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE";
            order: number;
            isFinal: boolean;
            createdAt: Date;
            updatedAt: Date;
        }[];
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
    }>;
    approveProject(user: JwtPayload, id: string): Promise<{
        message: string;
    }>;
    rejectProject(user: JwtPayload, id: string, body: {
        reason: string;
    }): Promise<{
        message: string;
    }>;
    assignSupervisor(user: JwtPayload, id: string, body: unknown): Promise<{
        message: string;
    }>;
    archiveProject(user: JwtPayload, id: string): Promise<{
        message: string;
    }>;
    createMilestone(user: JwtPayload, id: string, body: unknown): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        title: string;
        status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE";
        projectId: string;
        dueDate: Date;
        order: number;
        isFinal: boolean;
    }>;
    findMilestones(user: JwtPayload, id: string): Promise<{
        id: string;
        projectId: string;
        title: string;
        description: string | null;
        dueDate: Date;
        status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE";
        order: number;
        isFinal: boolean;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    setMilestoneFinal(user: JwtPayload, projectId: string, milestoneId: string): Promise<{
        id: string;
        projectId: string;
        title: string;
        description: string | null;
        dueDate: Date;
        status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE";
        order: number;
        isFinal: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
}
