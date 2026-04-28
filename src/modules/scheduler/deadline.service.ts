import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { and, eq, lte, gte, ne } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { MailerService } from '@nestjs-modules/mailer';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import { milestones, projects } from '../../database/schemas/projects.schema';
import { users } from '../../database/schemas/auth.schema';
import { notifications } from '../../database/schemas/communications.schema';
import { NotificationsGateway } from '../notifications/notifications.gateway';

@Injectable()
export class DeadlineService {
  private readonly logger = new Logger(DeadlineService.name);

  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly mailer: MailerService,
    private readonly notifGateway: NotificationsGateway,
  ) {}

  @Cron('0 8 * * *')
  async checkDeadlines() {
    this.logger.log('Vérification des échéances en cours…');
    const now = new Date();
    const in7d = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const in1d = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);
    await this.sendDeadlineAlerts(in7d, 7);
    await this.sendDeadlineAlerts(in1d, 1);
    await this.markOverdueMilestones(now);
    this.logger.log('Vérification des échéances terminée');
  }

  private async sendDeadlineAlerts(targetDate: Date, daysLeft: number) {
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const dueMilestones = await this.db
      .select({
        milestoneId: milestones.id,
        milestoneTitle: milestones.title,
        dueDate: milestones.dueDate,
        projectId: milestones.projectId,
        projectTitle: projects.title,
        studentId: projects.studentId,
        supervisorId: projects.supervisorId,
        studentEmail: users.email,
        studentName: users.firstName,
      })
      .from(milestones)
      .innerJoin(projects, eq(milestones.projectId, projects.id))
      .innerJoin(users, eq(projects.studentId, users.id))
      .where(
        and(
          gte(milestones.dueDate, startOfDay),
          lte(milestones.dueDate, endOfDay),
          ne(milestones.status, 'COMPLETED'),
          ne(milestones.status, 'OVERDUE'),
          eq(projects.status, 'EN_COURS'),
        ),
      );

    for (const milestone of dueMilestones) {
      const label = daysLeft === 1 ? 'demain' : `dans ${daysLeft} jours`;
      const title = `⏰ Échéance ${label} — ${milestone.milestoneTitle}`;
      const message = `Le jalon "${milestone.milestoneTitle}" du projet "${milestone.projectTitle}" expire ${label}.`;

      const notif = await this.db
        .insert(notifications)
        .values({
          userId: milestone.studentId,
          title,
          message,
          type: 'DEADLINE',
          entityType: 'milestone',
          entityId: milestone.milestoneId,
          isRead: false,
        })
        .returning();

      if (notif[0])
        this.notifGateway.emitToUser(milestone.studentId, 'notification:new', {
          id: notif[0].id,
          title: notif[0].title,
          message: notif[0].message,
          type: notif[0].type,
          createdAt: notif[0].createdAt,
        });

      await this.mailer.sendMail({
        to: milestone.studentEmail,
        subject: `SUSTPA — ${title}`,
        html: `<p>Bonjour ${milestone.studentName},</p><p>Rappel : le jalon <strong>${milestone.milestoneTitle}</strong> du projet <strong>${milestone.projectTitle}</strong> arrive à échéance <strong>${label}</strong>.</p><p>Date limite : <strong>${new Date(milestone.dueDate).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</strong></p><a href="${process.env.FRONTEND_URL}/projects/${milestone.projectId}" style="display:inline-block;background:#2563eb;color:white;padding:10px 24px;border-radius:8px;text-decoration:none;font-weight:600;margin-top:12px">Voir le projet</a>`,
      });

      if (daysLeft === 1 && milestone.supervisorId) {
        const supervisorNotif = await this.db
          .insert(notifications)
          .values({
            userId: milestone.supervisorId,
            title: `⏰ Échéance demain — ${milestone.projectTitle}`,
            message: `Le jalon "${milestone.milestoneTitle}" expire demain.`,
            type: 'DEADLINE',
            entityType: 'milestone',
            entityId: milestone.milestoneId,
            isRead: false,
          })
          .returning();

        if (supervisorNotif[0])
          this.notifGateway.emitToUser(
            milestone.supervisorId,
            'notification:new',
            {
              id: supervisorNotif[0].id,
              title: supervisorNotif[0].title,
              message: supervisorNotif[0].message,
              type: supervisorNotif[0].type,
              createdAt: supervisorNotif[0].createdAt,
            },
          );
      }
    }

    this.logger.log(
      `Alertes J-${daysLeft} envoyées : ${dueMilestones.length} jalon(s)`,
    );
  }

  private async markOverdueMilestones(now: Date) {
    const overdue = await this.db
      .select({ id: milestones.id })
      .from(milestones)
      .where(
        and(
          lte(milestones.dueDate, now),
          ne(milestones.status, 'COMPLETED'),
          ne(milestones.status, 'OVERDUE'),
        ),
      );

    for (const m of overdue) {
      await this.db
        .update(milestones)
        .set({ status: 'OVERDUE' })
        .where(eq(milestones.id, m.id));
    }
    this.logger.log(`${overdue.length} jalon(s) marqué(s) OVERDUE`);
  }

  // MODIFIÉ : rapport envoyé aux RESPONSIBLE (remplace RESPONSIBLE)
  @Cron('0 8 * * 1')
  async sendWeeklyReport() {
    this.logger.log('Envoi rapport hebdomadaire responsables…');

    const responsibles = await this.db
      .select({ id: users.id, email: users.email, firstName: users.firstName })
      .from(users)
      .where(eq(users.role, 'RESPONSIBLE')); // ← MODIFIÉ

    for (const responsible of responsibles) {
      const overdueCount = await this.db
        .select({ id: milestones.id })
        .from(milestones)
        .where(eq(milestones.status, 'OVERDUE'));

      await this.mailer.sendMail({
        to: responsible.email,
        subject: 'SUSTPA — Rapport hebdomadaire',
        html: `
          <p>Bonjour ${responsible.firstName},</p>
          <p>Voici le résumé hebdomadaire SUSTPA :</p>
          <ul><li><strong>${overdueCount.length}</strong> jalon(s) en retard</li></ul>
          <a href="${process.env.FRONTEND_URL}/reports" style="display:inline-block;background:#2563eb;color:white;padding:10px 24px;border-radius:8px;text-decoration:none;font-weight:600;margin-top:12px">Voir le tableau de bord</a>
        `,
      });
    }
  }
}
