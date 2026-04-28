import type { Response as ExpressResponse } from 'express';
import { DeliverablesService } from './deliverables.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export declare class DeliverablesController {
    private readonly deliverablesService;
    constructor(deliverablesService: DeliverablesService);
    uploadDeliverable(user: JwtPayload, body: unknown, file: Express.Multer.File): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        status: "PENDING" | "APPROVED" | "REVISION_REQUESTED";
        studentId: string;
        projectId: string;
        milestoneId: string;
        version: number;
        fileUrl: string;
        filePublicId: string;
        fileSize: number;
        mimeType: string;
    }>;
    findAll(user: JwtPayload): Promise<{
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
    }[]>;
    streamFile(user: JwtPayload, id: string, res: ExpressResponse): Promise<void>;
    findOne(user: JwtPayload, id: string): Promise<{
        signedUrl: string;
        versions: {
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
        reviews: {
            id: string;
            deliverableId: string;
            reviewerId: string;
            status: "PENDING" | "APPROVED" | "REVISION_REQUESTED" | null;
            comment: string | null;
            createdAt: Date;
        }[];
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
    }>;
    findVersions(user: JwtPayload, projectId: string, milestoneId: string): Promise<{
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
    }[]>;
    reviewDeliverable(user: JwtPayload, id: string, body: unknown): Promise<{
        message: string;
    }>;
    addComment(user: JwtPayload, id: string, body: unknown): Promise<{
        id: string;
        createdAt: Date;
        status: "PENDING" | "APPROVED" | "REVISION_REQUESTED" | null;
        deliverableId: string;
        reviewerId: string;
        comment: string | null;
    }>;
    getAuditLog(user: JwtPayload, id: string): Promise<{
        id: string;
        actorId: string;
        action: string;
        entityType: string;
        entityId: string;
        metadata: string | null;
        createdAt: Date;
    }[]>;
}
