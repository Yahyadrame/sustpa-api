import { NotificationsService } from './notifications.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export declare class NotificationsController {
    private readonly notificationsService;
    constructor(notificationsService: NotificationsService);
    findAll(user: JwtPayload): Promise<{
        id: string;
        userId: string;
        title: string;
        message: string;
        type: string;
        entityType: string | null;
        entityId: string | null;
        isRead: boolean;
        createdAt: Date;
    }[]>;
    getUnreadCount(user: JwtPayload): Promise<{
        count: number;
    }>;
    markAllAsRead(user: JwtPayload): Promise<{
        message: string;
    }>;
    markAsRead(user: JwtPayload, id: string): Promise<{
        message: string;
    }>;
    remove(user: JwtPayload, id: string): Promise<{
        message: string;
    }>;
}
