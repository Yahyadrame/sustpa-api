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
exports.AdminService = void 0;
const common_1 = require("@nestjs/common");
const mailer_1 = require("@nestjs-modules/mailer");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const database_module_1 = require("../../database/database.module");
const auth_schema_1 = require("../../database/schemas/auth.schema");
const deliverables_schema_1 = require("../../database/schemas/deliverables.schema");
const projects_schema_1 = require("../../database/schemas/projects.schema");
const users_service_1 = require("../users/users.service");
let AdminService = class AdminService {
    db;
    mailer;
    usersService;
    constructor(db, mailer, usersService) {
        this.db = db;
        this.mailer = mailer;
        this.usersService = usersService;
    }
    guard(actor) {
        if (actor.role !== 'ADMIN')
            throw new common_1.ForbiddenException("Réservé à l'administrateur");
    }
    async getAdminStats(actor) {
        this.guard(actor);
        const allUsers = await this.db
            .select({
            id: auth_schema_1.users.id,
            role: auth_schema_1.users.role,
            isActive: auth_schema_1.users.isActive,
            firstName: auth_schema_1.users.firstName,
            lastName: auth_schema_1.users.lastName,
            email: auth_schema_1.users.email,
            createdAt: auth_schema_1.users.createdAt,
        })
            .from(auth_schema_1.users)
            .orderBy((0, drizzle_orm_1.desc)(auth_schema_1.users.createdAt));
        const totalUsers = allUsers.length;
        const activeUsers = allUsers.filter((u) => u.isActive).length;
        const totalStudents = allUsers.filter((u) => u.role === 'STUDENT').length;
        const totalTeachers = allUsers.filter((u) => u.role === 'TEACHER' || u.role === 'RESPONSIBLE').length;
        const totalResponsibles = allUsers.filter((u) => u.role === 'RESPONSIBLE').length;
        const totalJury = allUsers.filter((u) => u.role === 'JURY_MEMBER').length;
        const allProjects = await this.db
            .select({ status: projects_schema_1.projects.status })
            .from(projects_schema_1.projects);
        const totalProjects = allProjects.length;
        const projectsByStatus = allProjects.reduce((acc, p) => {
            acc[p.status] = (acc[p.status] ?? 0) + 1;
            return acc;
        }, {});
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
    async getAuditLogs(actor, page = 1, limit = 50, filter) {
        this.guard(actor);
        const offset = (page - 1) * limit;
        const baseQuery = this.db
            .select({
            log: deliverables_schema_1.auditLogs,
            actor: {
                firstName: auth_schema_1.users.firstName,
                lastName: auth_schema_1.users.lastName,
                email: auth_schema_1.users.email,
            },
        })
            .from(deliverables_schema_1.auditLogs)
            .leftJoin(auth_schema_1.users, (0, drizzle_orm_1.eq)(deliverables_schema_1.auditLogs.actorId, auth_schema_1.users.id))
            .orderBy((0, drizzle_orm_1.desc)(deliverables_schema_1.auditLogs.createdAt))
            .limit(limit)
            .offset(offset);
        const logs = filter
            ? await baseQuery.where((0, drizzle_orm_1.like)(deliverables_schema_1.auditLogs.action, `%${filter}%`))
            : await baseQuery;
        const [{ value: total }] = await this.db
            .select({ value: (0, drizzle_orm_1.count)() })
            .from(deliverables_schema_1.auditLogs);
        const data = logs.map(({ log, actor: a }) => ({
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
    async changeUserRole(actor, userId, role, responsibleLevel) {
        return this.usersService.changeUserRole(actor, userId, role, responsibleLevel);
    }
    async forcePasswordReset(actor, userId) {
        this.guard(actor);
        const [user] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, userId))
            .limit(1);
        if (!user)
            throw new common_1.NotFoundException('Utilisateur introuvable');
        await this.db
            .update(auth_schema_1.users)
            .set({ isFirstLogin: true, updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, userId));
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
        await this.db.insert(deliverables_schema_1.auditLogs).values({
            actorId: actor.sub,
            action: 'PASSWORD_RESET_FORCED',
            entityType: 'user',
            entityId: userId,
            metadata: null,
        });
        return {
            message: "Réinitialisation forcée. L'utilisateur devra changer son mot de passe.",
        };
    }
    async bulkAction(actor, dto) {
        this.guard(actor);
        switch (dto.action) {
            case 'ACTIVATE':
                await this.db
                    .update(auth_schema_1.users)
                    .set({ isActive: true, updatedAt: new Date() })
                    .where((0, drizzle_orm_1.inArray)(auth_schema_1.users.id, dto.userIds));
                await this.db.insert(deliverables_schema_1.auditLogs).values({
                    actorId: actor.sub,
                    action: 'BULK_ACTIVATE',
                    entityType: 'user',
                    entityId: dto.userIds[0],
                    metadata: JSON.stringify({ count: dto.userIds.length }),
                });
                return { message: `${dto.userIds.length} compte(s) activé(s)` };
            case 'DEACTIVATE':
                if (dto.userIds.includes(actor.sub))
                    throw new common_1.ForbiddenException('Vous ne pouvez pas désactiver votre propre compte');
                await this.db
                    .update(auth_schema_1.users)
                    .set({ isActive: false, updatedAt: new Date() })
                    .where((0, drizzle_orm_1.inArray)(auth_schema_1.users.id, dto.userIds));
                await this.db.insert(deliverables_schema_1.auditLogs).values({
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
                    id: auth_schema_1.users.id,
                    firstName: auth_schema_1.users.firstName,
                    lastName: auth_schema_1.users.lastName,
                    email: auth_schema_1.users.email,
                    role: auth_schema_1.users.role,
                    isActive: auth_schema_1.users.isActive,
                    createdAt: auth_schema_1.users.createdAt,
                })
                    .from(auth_schema_1.users)
                    .where((0, drizzle_orm_1.inArray)(auth_schema_1.users.id, dto.userIds));
                return { users: selectedUsers };
            }
            case 'SEND_EMAIL': {
                const targets = await this.db
                    .select({ email: auth_schema_1.users.email, firstName: auth_schema_1.users.firstName })
                    .from(auth_schema_1.users)
                    .where((0, drizzle_orm_1.inArray)(auth_schema_1.users.id, dto.userIds));
                await Promise.all(targets.map((t) => this.mailer
                    .sendMail({
                    to: t.email,
                    subject: dto.subject,
                    html: `<p>Bonjour ${t.firstName},</p><p>${dto.message.replace(/\n/g, '<br/>')}</p><br/><p>L'équipe SUSTPA</p>`,
                })
                    .catch(() => null)));
                await this.db.insert(deliverables_schema_1.auditLogs).values({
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
                throw new common_1.ForbiddenException('Action non reconnue');
        }
    }
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase,
        mailer_1.MailerService,
        users_service_1.UsersService])
], AdminService);
//# sourceMappingURL=admin.service.js.map