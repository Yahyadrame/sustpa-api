import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { MailerService } from '@nestjs-modules/mailer';
import * as schema from '../../database/schemas/index';
import { NotificationsGateway } from '../notifications/notifications.gateway';
export declare class DeadlineService {
    private readonly db;
    private readonly mailer;
    private readonly notifGateway;
    private readonly logger;
    constructor(db: NodePgDatabase<typeof schema>, mailer: MailerService, notifGateway: NotificationsGateway);
    checkDeadlines(): Promise<void>;
    private sendDeadlineAlerts;
    private markOverdueMilestones;
    sendWeeklyReport(): Promise<void>;
}
