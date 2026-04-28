import { AdminService } from './admin.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export declare class AdminController {
    private readonly adminService;
    constructor(adminService: AdminService);
    getStats(user: JwtPayload): Promise<import("./admin.types").AdminStats>;
    getAuditLogs(user: JwtPayload, page?: string, limit?: string, filter?: string): Promise<import("./admin.types").PaginatedAudit>;
    changeRole(user: JwtPayload, id: string, body: unknown): Promise<{
        message: string;
    }>;
    forceReset(user: JwtPayload, id: string): Promise<{
        message: string;
    }>;
    bulkAction(user: JwtPayload, body: unknown): Promise<{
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
