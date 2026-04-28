import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schemas/index';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export type NotificationType = 'DEADLINE' | 'VALIDATION' | 'MEET' | 'SYSTEM';
export interface CreateNotificationPayload {
    userId: string;
    title: string;
    message: string;
    type: NotificationType;
    entityType?: string;
    entityId?: string;
}
export declare class NotificationsService {
    private readonly db;
    constructor(db: NodePgDatabase<typeof schema>);
    create(payload: CreateNotificationPayload): Promise<{
        id: string;
        createdAt: Date;
        userId: string;
        title: string;
        type: string;
        message: string;
        entityType: string | null;
        entityId: string | null;
        isRead: boolean;
    }>;
    findAll(actor: JwtPayload): Promise<{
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
    countUnread(userId: string): Promise<number>;
    markAsRead(actor: JwtPayload, id: string): Promise<{
        message: string;
    }>;
    markAllAsRead(actor: JwtPayload): Promise<{
        message: string;
    }>;
    remove(actor: JwtPayload, id: string): Promise<{
        message: string;
    }>;
}
