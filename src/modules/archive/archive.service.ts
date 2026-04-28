import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { eq, desc } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { MailerService } from '@nestjs-modules/mailer';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import { projects } from '../../database/schemas/projects.schema';
import { users } from '../../database/schemas/auth.schema';
import { auditLogs } from '../../database/schemas/deliverables.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';

import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { ArchiveProjectDto } from './dto/archive-project.dto';

const ARCHIVE_ROLES = ['RESPONSIBLE', 'ADMIN'] as const;

@Injectable()
export class ArchiveService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly mailer: MailerService,
    private readonly notifService: NotificationsService,
    private readonly notifGateway: NotificationsGateway,
  ) {}

  async archiveProject(
    actor: JwtPayload,
    projectId: string,
    dto: ArchiveProjectDto,
  ) {
    // MODIFIÉ : RESPONSIBLE → RESPONSIBLE
    if (!(ARCHIVE_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException('Seul le responsable peut archiver');
    }

    const [project] = await this.db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!project) throw new NotFoundException('Projet introuvable');

    if (project.status !== 'SOUTENU') {
      throw new BadRequestException(
        'Seuls les projets soutenus peuvent être archivés',
      );
    }

    await this.db
      .update(projects)
      .set({ status: 'ARCHIVE', updatedAt: new Date() })
      .where(eq(projects.id, projectId));

    await this.db.insert(auditLogs).values({
      actorId: actor.sub,
      action: 'PROJECT_ARCHIVED',
      entityType: 'project',
      entityId: projectId,
      metadata: JSON.stringify({ notes: dto.notes }),
    });

    const [student] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, project.studentId))
      .limit(1);

    if (student) {
      const notif = await this.notifService.create({
        userId: student.id,
        title: 'Projet archivé',
        message: `Votre projet "${project.title}" a été archivé avec succès.`,
        type: 'SYSTEM',
        entityType: 'project',
        entityId: projectId,
      });

      this.notifGateway.emitToUser(student.id, 'notification:new', {
        id: notif.id,
        title: notif.title,
        message: notif.message,
        type: notif.type,
        createdAt: notif.createdAt,
      });

      await this.mailer.sendMail({
        to: student.email,
        subject: `SUSTPA — Projet archivé : ${project.title}`,
        html: `
          <p>Bonjour ${student.firstName},</p>
          <p>Votre projet <strong>${project.title}</strong> a été officiellement archivé.</p>
          ${dto.notes ? `<p><strong>Note du responsable :</strong> ${dto.notes}</p>` : ''}
          <p>Félicitations pour votre travail !</p>
        `,
      });
    }

    return { message: 'Projet archivé avec succès' };
  }

  async findArchivedProjects(actor: JwtPayload) {
    // MODIFIÉ : RESPONSIBLE → RESPONSIBLE
    if (
      !(['RESPONSIBLE', 'ADMIN', 'TEACHER'] as readonly string[]).includes(
        actor.role,
      )
    ) {
      throw new ForbiddenException('Accès refusé');
    }

    return this.db
      .select({
        id: projects.id,
        title: projects.title,
        type: projects.type,
        academicYear: projects.academicYear,
        updatedAt: projects.updatedAt,
        studentName: users.firstName,
        studentLastName: users.lastName,
      })
      .from(projects)
      .leftJoin(users, eq(projects.studentId, users.id))
      .where(eq(projects.status, 'ARCHIVE'))
      .orderBy(desc(projects.updatedAt));
  }
}
