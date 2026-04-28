import { MeetService } from './meet.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export declare class MeetController {
    private readonly meetService;
    constructor(meetService: MeetService);
    createSession(user: JwtPayload, body: unknown): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        studentId: string;
        supervisorId: string;
        projectId: string;
        agenda: string | null;
        meetingLink: string;
        scheduledAt: Date;
        durationMin: number;
        isConfirmed: boolean;
        report: string | null;
        archivedAt: Date | null;
    }>;
    findAll(user: JwtPayload): Promise<{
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
    }[]>;
    findOne(user: JwtPayload, id: string): Promise<{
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
    }>;
    updateSession(user: JwtPayload, id: string, body: unknown): Promise<{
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
    }>;
    confirmSession(user: JwtPayload, id: string): Promise<{
        message: string;
    }>;
    submitReport(user: JwtPayload, id: string, body: {
        report: string;
    }): Promise<{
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
    }>;
    deleteSession(user: JwtPayload, id: string): Promise<{
        message: string;
    }>;
}
