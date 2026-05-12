import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schemas/index';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { CreateProjectDto } from './dto/create-project.dto';
import type { UpdateProjectDto } from './dto/update-project.dto';
import type { CreateSubjectDto } from './dto/create-subject.dto';
import type { ApplySubjectDto } from './dto/apply-subject.dto';
import type { CreateMilestoneDto } from './dto/create-milestone.dto';
import type { AssignSupervisorDto } from './dto/assign-supervisor.dto';
import type { ReviewApplicationDto } from './dto/review-application.dto';
export interface ValidateSubjectPayload {
    action: 'APPROVE' | 'REJECT';
    reason?: string;
    supervisorId?: string;
}
export declare class ProjectsService {
    private readonly db;
    constructor(db: NodePgDatabase<typeof schema>);
    private audit;
    private assertResponsibleScope;
    private getProjectType;
    private getResponsibleAllowedTypes;
    private currentAcademicYear;
    createProject(actor: JwtPayload, dto: CreateProjectDto): Promise<{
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
    updateProject(actor: JwtPayload, id: string, dto: UpdateProjectDto): Promise<{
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
    findAllProjects(actor: JwtPayload): Promise<{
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
    findProjectById(actor: JwtPayload, id: string): Promise<{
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
    reviewProject(actor: JwtPayload, id: string, action: 'APPROVE' | 'REJECT', reason?: string): Promise<{
        message: string;
    }>;
    assignSupervisor(actor: JwtPayload, projectId: string, dto: AssignSupervisorDto): Promise<{
        message: string;
    }>;
    archiveProject(actor: JwtPayload, id: string): Promise<{
        message: string;
    }>;
    createMilestone(actor: JwtPayload, projectId: string, dto: CreateMilestoneDto): Promise<{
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
    findMilestonesByProject(_actor: JwtPayload, projectId: string): Promise<{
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
    setMilestoneFinal(actor: JwtPayload, projectId: string, milestoneId: string): Promise<{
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
    checkAndSubmitProject(projectId: string, milestoneId: string): Promise<void>;
    createSubject(actor: JwtPayload, dto: CreateSubjectDto): Promise<{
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
    findAllSubjects(actor: JwtPayload): Promise<{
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
    deleteSubject(actor: JwtPayload, subjectId: string): Promise<{
        message: string;
    }>;
    findPendingSubjects(actor: JwtPayload): Promise<{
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
    validateSubject(actor: JwtPayload, subjectId: string, payload: ValidateSubjectPayload): Promise<{
        message: string;
    }>;
    findSubjectById(id: string): Promise<{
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
    applyToSubject(actor: JwtPayload, dto: ApplySubjectDto): Promise<{
        id: string;
        createdAt: Date;
        status: "PENDING" | "ACCEPTED" | "REJECTED";
        studentId: string;
        subjectId: string;
        message: string | null;
    }>;
    reviewApplication(actor: JwtPayload, applicationId: string, dto: ReviewApplicationDto): Promise<{
        message: string;
    }>;
    getMyApplications(actor: JwtPayload): Promise<{
        id: string;
        subjectId: string;
        studentId: string;
        message: string | null;
        status: "PENDING" | "ACCEPTED" | "REJECTED";
        createdAt: Date;
    }[]>;
}
