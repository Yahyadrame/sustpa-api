import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { MailerService } from '@nestjs-modules/mailer';
import * as schema from '../../database/schemas/index';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { ArchiveProjectDto } from './dto/archive-project.dto';
export declare class ArchiveService {
    private readonly db;
    private readonly mailer;
    private readonly notifService;
    private readonly notifGateway;
    constructor(db: NodePgDatabase<typeof schema>, mailer: MailerService, notifService: NotificationsService, notifGateway: NotificationsGateway);
    archiveProject(actor: JwtPayload, projectId: string, dto: ArchiveProjectDto): Promise<{
        message: string;
    }>;
    findArchivedProjects(actor: JwtPayload): Promise<{
        id: string;
        title: string;
        type: "PFE" | "MEMOIRE" | "THESE";
        academicYear: string;
        updatedAt: Date;
        studentName: string | null;
        studentLastName: string | null;
    }[]>;
}
