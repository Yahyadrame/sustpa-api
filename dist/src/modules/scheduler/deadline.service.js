"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var DeadlineService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeadlineService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const mailer_1 = require("@nestjs-modules/mailer");
const database_module_1 = require("../../database/database.module");
const projects_schema_1 = require("../../database/schemas/projects.schema");
const auth_schema_1 = require("../../database/schemas/auth.schema");
const communications_schema_1 = require("../../database/schemas/communications.schema");
const notifications_gateway_1 = require("../notifications/notifications.gateway");
let DeadlineService = DeadlineService_1 = class DeadlineService {
    db;
    mailer;
    notifGateway;
    logger = new common_1.Logger(DeadlineService_1.name);
    constructor(db, mailer, notifGateway) {
        this.db = db;
        this.mailer = mailer;
        this.notifGateway = notifGateway;
    }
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
    async sendDeadlineAlerts(targetDate, daysLeft) {
        const startOfDay = new Date(targetDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(targetDate);
        endOfDay.setHours(23, 59, 59, 999);
        const dueMilestones = await this.db
            .select({
            milestoneId: projects_schema_1.milestones.id,
            milestoneTitle: projects_schema_1.milestones.title,
            dueDate: projects_schema_1.milestones.dueDate,
            projectId: projects_schema_1.milestones.projectId,
            projectTitle: projects_schema_1.projects.title,
            studentId: projects_schema_1.projects.studentId,
            supervisorId: projects_schema_1.projects.supervisorId,
            studentEmail: auth_schema_1.users.email,
            studentName: auth_schema_1.users.firstName,
        })
            .from(projects_schema_1.milestones)
            .innerJoin(projects_schema_1.projects, (0, drizzle_orm_1.eq)(projects_schema_1.milestones.projectId, projects_schema_1.projects.id))
            .innerJoin(auth_schema_1.users, (0, drizzle_orm_1.eq)(projects_schema_1.projects.studentId, auth_schema_1.users.id))
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.gte)(projects_schema_1.milestones.dueDate, startOfDay), (0, drizzle_orm_1.lte)(projects_schema_1.milestones.dueDate, endOfDay), (0, drizzle_orm_1.ne)(projects_schema_1.milestones.status, 'COMPLETED'), (0, drizzle_orm_1.ne)(projects_schema_1.milestones.status, 'OVERDUE'), (0, drizzle_orm_1.eq)(projects_schema_1.projects.status, 'EN_COURS')));
        for (const milestone of dueMilestones) {
            const label = daysLeft === 1 ? 'demain' : `dans ${daysLeft} jours`;
            const title = `⏰ Échéance ${label} — ${milestone.milestoneTitle}`;
            const message = `Le jalon "${milestone.milestoneTitle}" du projet "${milestone.projectTitle}" expire ${label}.`;
            const notif = await this.db
                .insert(communications_schema_1.notifications)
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
                    .insert(communications_schema_1.notifications)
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
                    this.notifGateway.emitToUser(milestone.supervisorId, 'notification:new', {
                        id: supervisorNotif[0].id,
                        title: supervisorNotif[0].title,
                        message: supervisorNotif[0].message,
                        type: supervisorNotif[0].type,
                        createdAt: supervisorNotif[0].createdAt,
                    });
            }
        }
        this.logger.log(`Alertes J-${daysLeft} envoyées : ${dueMilestones.length} jalon(s)`);
    }
    async markOverdueMilestones(now) {
        const overdue = await this.db
            .select({ id: projects_schema_1.milestones.id })
            .from(projects_schema_1.milestones)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.lte)(projects_schema_1.milestones.dueDate, now), (0, drizzle_orm_1.ne)(projects_schema_1.milestones.status, 'COMPLETED'), (0, drizzle_orm_1.ne)(projects_schema_1.milestones.status, 'OVERDUE')));
        for (const m of overdue) {
            await this.db
                .update(projects_schema_1.milestones)
                .set({ status: 'OVERDUE' })
                .where((0, drizzle_orm_1.eq)(projects_schema_1.milestones.id, m.id));
        }
        this.logger.log(`${overdue.length} jalon(s) marqué(s) OVERDUE`);
    }
    async sendWeeklyReport() {
        this.logger.log('Envoi rapport hebdomadaire responsables…');
        const responsibles = await this.db
            .select({ id: auth_schema_1.users.id, email: auth_schema_1.users.email, firstName: auth_schema_1.users.firstName })
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.role, 'RESPONSIBLE'));
        for (const responsible of responsibles) {
            const overdueCount = await this.db
                .select({ id: projects_schema_1.milestones.id })
                .from(projects_schema_1.milestones)
                .where((0, drizzle_orm_1.eq)(projects_schema_1.milestones.status, 'OVERDUE'));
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
};
exports.DeadlineService = DeadlineService;
__decorate([
    (0, schedule_1.Cron)('0 8 * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], DeadlineService.prototype, "checkDeadlines", null);
__decorate([
    (0, schedule_1.Cron)('0 8 * * 1'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], DeadlineService.prototype, "sendWeeklyReport", null);
exports.DeadlineService = DeadlineService = DeadlineService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase,
        mailer_1.MailerService,
        notifications_gateway_1.NotificationsGateway])
], DeadlineService);
//# sourceMappingURL=deadline.service.js.map