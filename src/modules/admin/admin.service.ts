import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { eq, desc, count, inArray, like } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import { users } from '../../database/schemas/auth.schema';
import { auditLogs } from '../../database/schemas/deliverables.schema';
import { projects } from '../../database/schemas/projects.schema';
import { UsersService } from '../users/users.service';

import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { BulkActionDto } from './dto/bulk-action.dto';
import type { AdminStats, AuditEntry, PaginatedAudit } from './admin.types';

@Injectable()
export class AdminService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly mailer: MailerService,
    // CORRECTION BUG 11 : injecter UsersService pour déléguer changeUserRole
    // Évite la duplication de logique et garantit que responsibleLevel
    // est toujours persisté via un seul point d'entrée
    private readonly usersService: UsersService,
  ) {}

  private guard(actor: JwtPayload) {
    if (actor.role !== 'ADMIN')
      throw new ForbiddenException("Réservé à l'administrateur");
  }

  async getAdminStats(actor: JwtPayload): Promise<AdminStats> {
    this.guard(actor);

    const allUsers = await this.db
      .select({
        id: users.id,
        role: users.role,
        isActive: users.isActive,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt));

    const totalUsers = allUsers.length;
    const activeUsers = allUsers.filter((u) => u.isActive).length;
    const totalStudents = allUsers.filter((u) => u.role === 'STUDENT').length;
    const totalTeachers = allUsers.filter(
      (u) => u.role === 'TEACHER' || u.role === 'RESPONSIBLE',
    ).length;
    const totalResponsibles = allUsers.filter(
      (u) => u.role === 'RESPONSIBLE',
    ).length;
    const totalJury = allUsers.filter((u) => u.role === 'JURY_MEMBER').length;

    const allProjects = await this.db
      .select({ status: projects.status })
      .from(projects);
    const totalProjects = allProjects.length;
    const projectsByStatus = allProjects.reduce<Record<string, number>>(
      (acc, p) => {
        acc[p.status] = (acc[p.status] ?? 0) + 1;
        return acc;
      },
      {},
    );

    const recentUsers = allUsers.slice(0, 8).map((u) => ({
      id: u.id,
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
    }));

    return {
      totalUsers,
      activeUsers,
      totalStudents,
      totalTeachers,
      totalDeptHeads: totalResponsibles,
      totalJury,
      totalProjects,
      projectsByStatus,
      recentUsers,
    };
  }

  async getAuditLogs(
    actor: JwtPayload,
    page: number = 1,
    limit: number = 50,
    filter?: string,
  ): Promise<PaginatedAudit> {
    this.guard(actor);

    const offset = (page - 1) * limit;
    const baseQuery = this.db
      .select({
        log: auditLogs,
        actor: {
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
        },
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset);

    const logs = filter
      ? await baseQuery.where(like(auditLogs.action, `%${filter}%`))
      : await baseQuery;

    const [{ value: total }] = await this.db
      .select({ value: count() })
      .from(auditLogs);

    const data: AuditEntry[] = logs.map(({ log, actor: a }) => ({
      id: log.id,
      actorId: log.actorId,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      metadata: log.metadata,
      createdAt: log.createdAt,
      actor: a ?? null,
    }));

    return { data, total: Number(total), page, limit };
  }

  // CORRECTION BUG 11 : déléguer à usersService.changeUserRole
  // pour éviter la duplication et garantir que responsibleLevel est persisté
  async changeUserRole(
    actor: JwtPayload,
    userId: string,
    role: string,
    responsibleLevel?: string,
  ) {
    return this.usersService.changeUserRole(
      actor,
      userId,
      role,
      responsibleLevel,
    );
  }

  async forcePasswordReset(actor: JwtPayload, userId: string) {
    this.guard(actor);

    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!user) throw new NotFoundException('Utilisateur introuvable');

    await this.db
      .update(users)
      .set({ isFirstLogin: true, updatedAt: new Date() } satisfies Partial<
        typeof users.$inferInsert
      >)
      .where(eq(users.id, userId));

    await this.mailer
      .sendMail({
        to: user.email,
        subject: 'SUSTPA — Réinitialisation de mot de passe requise',
        html: `
          <p>Bonjour ${user.firstName},</p>
          <p>L'administrateur a réinitialisé votre mot de passe.</p>
          <p>À votre prochaine connexion, vous serez invité(e) à définir un nouveau mot de passe.</p>
          <p>Votre mot de passe temporaire est : <strong>password123</strong></p>
          <br/><p>L'équipe SUSTPA</p>
        `,
      })
      .catch(() => null);

    await this.db.insert(auditLogs).values({
      actorId: actor.sub,
      action: 'PASSWORD_RESET_FORCED',
      entityType: 'user',
      entityId: userId,
      metadata: null,
    });

    return {
      message:
        "Réinitialisation forcée. L'utilisateur devra changer son mot de passe.",
    };
  }

  async bulkAction(actor: JwtPayload, dto: BulkActionDto) {
    this.guard(actor);

    switch (dto.action) {
      case 'ACTIVATE':
        await this.db
          .update(users)
          .set({ isActive: true, updatedAt: new Date() })
          .where(inArray(users.id, dto.userIds));
        await this.db.insert(auditLogs).values({
          actorId: actor.sub,
          action: 'BULK_ACTIVATE',
          entityType: 'user',
          entityId: dto.userIds[0],
          metadata: JSON.stringify({ count: dto.userIds.length }),
        });
        return { message: `${dto.userIds.length} compte(s) activé(s)` };

      case 'DEACTIVATE':
        if (dto.userIds.includes(actor.sub))
          throw new ForbiddenException(
            'Vous ne pouvez pas désactiver votre propre compte',
          );
        await this.db
          .update(users)
          .set({ isActive: false, updatedAt: new Date() })
          .where(inArray(users.id, dto.userIds));
        await this.db.insert(auditLogs).values({
          actorId: actor.sub,
          action: 'BULK_DEACTIVATE',
          entityType: 'user',
          entityId: dto.userIds[0],
          metadata: JSON.stringify({ count: dto.userIds.length }),
        });
        return { message: `${dto.userIds.length} compte(s) désactivé(s)` };

      case 'EXPORT_CSV': {
        const selectedUsers = await this.db
          .select({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
            role: users.role,
            isActive: users.isActive,
            createdAt: users.createdAt,
          })
          .from(users)
          .where(inArray(users.id, dto.userIds));
        return { users: selectedUsers };
      }

      case 'SEND_EMAIL': {
        const targets = await this.db
          .select({ email: users.email, firstName: users.firstName })
          .from(users)
          .where(inArray(users.id, dto.userIds));
        await Promise.all(
          targets.map((t) =>
            this.mailer
              .sendMail({
                to: t.email,
                subject: dto.subject!,
                html: `<p>Bonjour ${t.firstName},</p><p>${dto.message!.replace(/\n/g, '<br/>')}</p><br/><p>L'équipe SUSTPA</p>`,
              })
              .catch(() => null),
          ),
        );
        await this.db.insert(auditLogs).values({
          actorId: actor.sub,
          action: 'BULK_EMAIL_SENT',
          entityType: 'user',
          entityId: dto.userIds[0],
          metadata: JSON.stringify({
            count: targets.length,
            subject: dto.subject,
          }),
        });
        return { message: `Email envoyé à ${targets.length} utilisateur(s)` };
      }

      default:
        throw new ForbiddenException('Action non reconnue');
    }
  }
}
