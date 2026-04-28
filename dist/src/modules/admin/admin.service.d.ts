import { MailerService } from '@nestjs-modules/mailer';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schemas/index';
import { UsersService } from '../users/users.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { BulkActionDto } from './dto/bulk-action.dto';
import type { AdminStats, PaginatedAudit } from './admin.types';
export declare class AdminService {
    private readonly db;
    private readonly mailer;
    private readonly usersService;
    constructor(db: NodePgDatabase<typeof schema>, mailer: MailerService, usersService: UsersService);
    private guard;
    getAdminStats(actor: JwtPayload): Promise<AdminStats>;
    getAuditLogs(actor: JwtPayload, page?: number, limit?: number, filter?: string): Promise<PaginatedAudit>;
    changeUserRole(actor: JwtPayload, userId: string, role: string, responsibleLevel?: string): Promise<{
        message: string;
    }>;
    forcePasswordReset(actor: JwtPayload, userId: string): Promise<{
        message: string;
    }>;
    bulkAction(actor: JwtPayload, dto: BulkActionDto): Promise<{
        message: string;
        users?: undefined;
    } | {
        users: {
            id: string;
            firstName: string;
            lastName: string;
            email: string;
            role: "ADMIN" | "STUDENT" | "TEACHER" | "RESPONSIBLE" | "JURY_MEMBER";
            isActive: boolean;
            createdAt: Date;
        }[];
        message?: undefined;
    }>;
}
