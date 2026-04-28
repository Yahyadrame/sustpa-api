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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ArchiveService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const mailer_1 = require("@nestjs-modules/mailer");
const database_module_1 = require("../../database/database.module");
const projects_schema_1 = require("../../database/schemas/projects.schema");
const auth_schema_1 = require("../../database/schemas/auth.schema");
const deliverables_schema_1 = require("../../database/schemas/deliverables.schema");
const notifications_service_1 = require("../notifications/notifications.service");
const notifications_gateway_1 = require("../notifications/notifications.gateway");
const ARCHIVE_ROLES = ['RESPONSIBLE', 'ADMIN'];
let ArchiveService = class ArchiveService {
    db;
    mailer;
    notifService;
    notifGateway;
    constructor(db, mailer, notifService, notifGateway) {
        this.db = db;
        this.mailer = mailer;
        this.notifService = notifService;
        this.notifGateway = notifGateway;
    }
    async archiveProject(actor, projectId, dto) {
        if (!ARCHIVE_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException('Seul le responsable peut archiver');
        }
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, projectId))
            .limit(1);
        if (!project)
            throw new common_1.NotFoundException('Projet introuvable');
        if (project.status !== 'SOUTENU') {
            throw new common_1.BadRequestException('Seuls les projets soutenus peuvent être archivés');
        }
        await this.db
            .update(projects_schema_1.projects)
            .set({ status: 'ARCHIVE', updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, projectId));
        await this.db.insert(deliverables_schema_1.auditLogs).values({
            actorId: actor.sub,
            action: 'PROJECT_ARCHIVED',
            entityType: 'project',
            entityId: projectId,
            metadata: JSON.stringify({ notes: dto.notes }),
        });
        const [student] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, project.studentId))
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
    async findArchivedProjects(actor) {
        if (!['RESPONSIBLE', 'ADMIN', 'TEACHER'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        return this.db
            .select({
            id: projects_schema_1.projects.id,
            title: projects_schema_1.projects.title,
            type: projects_schema_1.projects.type,
            academicYear: projects_schema_1.projects.academicYear,
            updatedAt: projects_schema_1.projects.updatedAt,
            studentName: auth_schema_1.users.firstName,
            studentLastName: auth_schema_1.users.lastName,
        })
            .from(projects_schema_1.projects)
            .leftJoin(auth_schema_1.users, (0, drizzle_orm_1.eq)(projects_schema_1.projects.studentId, auth_schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.status, 'ARCHIVE'))
            .orderBy((0, drizzle_orm_1.desc)(projects_schema_1.projects.updatedAt));
    }
};
exports.ArchiveService = ArchiveService;
exports.ArchiveService = ArchiveService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase,
        mailer_1.MailerService,
        notifications_service_1.NotificationsService,
        notifications_gateway_1.NotificationsGateway])
], ArchiveService);
//# sourceMappingURL=archive.service.js.map