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
exports.DefenseService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mailer_1 = require("@nestjs-modules/mailer");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const database_module_1 = require("../../database/database.module");
const jury_schema_1 = require("../../database/schemas/jury.schema");
const projects_schema_1 = require("../../database/schemas/projects.schema");
const auth_schema_1 = require("../../database/schemas/auth.schema");
const notifications_service_1 = require("../notifications/notifications.service");
const notifications_gateway_1 = require("../notifications/notifications.gateway");
const MAX_JURY_MEMBERS = 8;
let DefenseService = class DefenseService {
    db;
    config;
    mailer;
    notifService;
    notifGateway;
    constructor(db, config, mailer, notifService, notifGateway) {
        this.db = db;
        this.config = config;
        this.mailer = mailer;
        this.notifService = notifService;
        this.notifGateway = notifGateway;
    }
    async notifyUser(userId, title, message, entityId, type = 'SYSTEM') {
        const notif = await this.notifService.create({
            userId,
            title,
            message,
            type,
            entityType: 'defense',
            entityId,
        });
        this.notifGateway.emitToUser(userId, 'notification:new', {
            id: notif.id,
            title: notif.title,
            message: notif.message,
            type: notif.type,
            createdAt: notif.createdAt,
        });
    }
    async createDefense(actor, dto) {
        if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Seul le responsable peut planifier les soutenances');
        }
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, dto.projectId))
            .limit(1);
        if (!project)
            throw new common_1.NotFoundException('Projet introuvable');
        if (project.status !== 'SOUMIS') {
            throw new common_1.BadRequestException('Le projet doit être en statut SOUMIS pour être soutenu (livrable final approuvé requis)');
        }
        const [existing] = await this.db
            .select()
            .from(jury_schema_1.defenses)
            .where((0, drizzle_orm_1.eq)(jury_schema_1.defenses.projectId, dto.projectId))
            .limit(1);
        if (existing) {
            throw new common_1.BadRequestException('Une soutenance existe déjà pour ce projet');
        }
        const [defense] = await this.db
            .insert(jury_schema_1.defenses)
            .values({
            projectId: dto.projectId,
            scheduledAt: new Date(dto.scheduledAt),
            room: dto.room,
        })
            .returning();
        if (project.supervisorId) {
            await this.db.insert(jury_schema_1.juryMembers).values({
                defenseId: defense.id,
                teacherId: project.supervisorId,
                juryRole: 'ENCADRANT',
            });
            await this.notifyUser(project.supervisorId, 'Désigné encadrant du jury', `Vous êtes membre du jury (ENCADRANT) pour la soutenance du projet "${project.title}" le ${new Date(dto.scheduledAt).toLocaleDateString('fr-FR')} — Salle ${dto.room}`, defense.id);
            const [supervisor] = await this.db
                .select()
                .from(auth_schema_1.users)
                .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, project.supervisorId))
                .limit(1);
            if (supervisor) {
                await this.mailer.sendMail({
                    to: supervisor.email,
                    subject: `SUSTPA — Soutenance planifiée : ${project.title}`,
                    html: `
            <p>Bonjour ${supervisor.firstName},</p>
            <p>Vous êtes membre du jury (encadrant) pour la soutenance suivante :</p>
            <table style="border-collapse:collapse;margin:16px 0">
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Projet :</td><td>${project.title}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Date :</td>
                <td>${new Date(dto.scheduledAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Heure :</td>
                <td>${new Date(dto.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Salle :</td><td>${dto.room}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Rôle :</td><td>Encadrant</td></tr>
            </table>
          `,
                });
            }
        }
        await this.notifyUser(project.studentId, 'Soutenance planifiée', `Votre soutenance est fixée au ${new Date(dto.scheduledAt).toLocaleDateString('fr-FR')} — Salle ${dto.room}`, defense.id);
        const [student] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, project.studentId))
            .limit(1);
        if (student) {
            await this.mailer.sendMail({
                to: student.email,
                subject: `SUSTPA — Soutenance planifiée : ${project.title}`,
                html: `
          <p>Bonjour ${student.firstName},</p>
          <p>Votre soutenance a été planifiée :</p>
          <table style="border-collapse:collapse;margin:16px 0">
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Projet :</td><td>${project.title}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Date :</td>
              <td>${new Date(dto.scheduledAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Heure :</td>
              <td>${new Date(dto.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Salle :</td><td>${dto.room}</td></tr>
          </table>
        `,
            });
        }
        return defense;
    }
    async findAllDefenses(actor) {
        const defensesList = await this.db
            .select({
            defense: jury_schema_1.defenses,
            project: {
                id: projects_schema_1.projects.id,
                title: projects_schema_1.projects.title,
                type: projects_schema_1.projects.type,
            },
        })
            .from(jury_schema_1.defenses)
            .leftJoin(projects_schema_1.projects, (0, drizzle_orm_1.eq)(jury_schema_1.defenses.projectId, projects_schema_1.projects.id))
            .orderBy((0, drizzle_orm_1.desc)(jury_schema_1.defenses.scheduledAt));
        const results = await Promise.all(defensesList.map(async (row) => {
            const jury = await this.db
                .select({
                id: jury_schema_1.juryMembers.id,
                teacherId: jury_schema_1.juryMembers.teacherId,
                juryRole: jury_schema_1.juryMembers.juryRole,
            })
                .from(jury_schema_1.juryMembers)
                .where((0, drizzle_orm_1.eq)(jury_schema_1.juryMembers.defenseId, row.defense.id));
            return {
                ...row.defense,
                project: row.project,
                jury,
            };
        }));
        let filteredResults = results;
        if (actor.role === 'STUDENT') {
            const studentProjects = await this.db
                .select({ id: projects_schema_1.projects.id })
                .from(projects_schema_1.projects)
                .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.studentId, actor.sub));
            const projectIds = studentProjects.map((p) => p.id);
            filteredResults = filteredResults.filter((r) => projectIds.includes(r.projectId));
        }
        else if (actor.role === 'JURY_MEMBER') {
            const juries = await this.db
                .select({ defenseId: jury_schema_1.juryMembers.defenseId })
                .from(jury_schema_1.juryMembers)
                .where((0, drizzle_orm_1.eq)(jury_schema_1.juryMembers.teacherId, actor.sub));
            const defenseIds = juries.map((j) => j.defenseId);
            filteredResults = filteredResults.filter((r) => defenseIds.includes(r.id));
        }
        return filteredResults;
    }
    async findDefenseById(actor, id) {
        const [defense] = await this.db
            .select()
            .from(jury_schema_1.defenses)
            .where((0, drizzle_orm_1.eq)(jury_schema_1.defenses.id, id))
            .limit(1);
        if (!defense)
            throw new common_1.NotFoundException('Soutenance introuvable');
        const jury = await this.db
            .select({
            id: jury_schema_1.juryMembers.id,
            teacherId: jury_schema_1.juryMembers.teacherId,
            juryRole: jury_schema_1.juryMembers.juryRole,
            grade: jury_schema_1.juryMembers.grade,
            comment: jury_schema_1.juryMembers.comment,
            teacher: {
                firstName: auth_schema_1.users.firstName,
                lastName: auth_schema_1.users.lastName,
                email: auth_schema_1.users.email,
            },
        })
            .from(jury_schema_1.juryMembers)
            .leftJoin(auth_schema_1.users, (0, drizzle_orm_1.eq)(jury_schema_1.juryMembers.teacherId, auth_schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(jury_schema_1.juryMembers.defenseId, id));
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, defense.projectId))
            .limit(1);
        const canManagePV = this.calculatePvPermissions(actor, project, jury);
        return { ...defense, jury, project, canManagePV };
    }
    calculatePvPermissions(actor, project, jury) {
        console.log('[AuthDebug] Actor:', actor.sub, actor.role);
        console.log('[AuthDebug] Jury:', JSON.stringify(jury));
        console.log('[AuthDebug] Project Supervisor:', project?.supervisorId);
        if (actor.role === 'ADMIN')
            return true;
        const isPresident = jury.some((j) => j.teacherId === actor.sub && j.juryRole === 'PRESIDENT');
        console.log('[AuthDebug] Is President:', isPresident);
        if (isPresident)
            return true;
        if (actor.role === 'RESPONSIBLE') {
            const isSupervisor = actor.sub === project?.supervisorId;
            console.log('[AuthDebug] Is Supervisor:', isSupervisor);
            return isSupervisor;
        }
        return false;
    }
    async updateDefense(actor, defenseId, dto) {
        if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Seul le responsable peut modifier la planification');
        }
        const [defense] = await this.db
            .select()
            .from(jury_schema_1.defenses)
            .where((0, drizzle_orm_1.eq)(jury_schema_1.defenses.id, defenseId))
            .limit(1);
        if (!defense)
            throw new common_1.NotFoundException('Soutenance introuvable');
        const updateData = { updatedAt: new Date() };
        if (dto.scheduledAt)
            updateData.scheduledAt = new Date(dto.scheduledAt);
        if (dto.room)
            updateData.room = dto.room;
        const [updated] = await this.db
            .update(jury_schema_1.defenses)
            .set(updateData)
            .where((0, drizzle_orm_1.eq)(jury_schema_1.defenses.id, defenseId))
            .returning();
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, defense.projectId))
            .limit(1);
        if (project) {
            const dateFormatted = new Date(updated.scheduledAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
            const timeFormatted = new Date(updated.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
            const msg = `La soutenance du projet "${project.title}" a été reprogrammée : ${dateFormatted} à ${timeFormatted} en salle ${updated.room}`;
            await this.notifyUser(project.studentId, 'Soutenance reprogrammée', msg, defenseId);
            const [student] = await this.db
                .select()
                .from(auth_schema_1.users)
                .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, project.studentId))
                .limit(1);
            if (student) {
                await this.mailer.sendMail({
                    to: student.email,
                    subject: `SUSTPA — Soutenance reprogrammée : ${project.title}`,
                    html: `<p>Bonjour ${student.firstName},</p><p>Votre soutenance a été reprogrammée.</p><p><strong>Nouvelle planification :</strong><br/>${dateFormatted} à ${timeFormatted}<br/>Salle : ${updated.room}</p>`,
                });
            }
            if (project.supervisorId) {
                await this.notifyUser(project.supervisorId, 'Soutenance reprogrammée', msg, defenseId);
                const [supervisor] = await this.db
                    .select()
                    .from(auth_schema_1.users)
                    .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, project.supervisorId))
                    .limit(1);
                if (supervisor) {
                    await this.mailer.sendMail({
                        to: supervisor.email,
                        subject: `SUSTPA — Soutenance reprogrammée : ${project.title}`,
                        html: `<p>Bonjour ${supervisor.firstName},</p><p>La soutenance du projet dont vous êtes encadrant a été reprogrammée.</p><p><strong>Nouvelle planification :</strong><br/>${dateFormatted} à ${timeFormatted}<br/>Salle : ${updated.room}</p>`,
                    });
                }
            }
        }
        return updated;
    }
    async assignJury(actor, defenseId, dto) {
        if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Rôle insuffisant');
        }
        const [defense] = await this.db
            .select()
            .from(jury_schema_1.defenses)
            .where((0, drizzle_orm_1.eq)(jury_schema_1.defenses.id, defenseId))
            .limit(1);
        if (!defense)
            throw new common_1.NotFoundException('Soutenance introuvable');
        if (!defense.scheduledAt) {
            throw new common_1.BadRequestException('La date de soutenance est manquante');
        }
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, defense.projectId))
            .limit(1);
        if (!project)
            throw new common_1.NotFoundException('Projet lié introuvable');
        if (project.supervisorId) {
            const supervisorInDto = dto.members.find((m) => m.teacherId === project.supervisorId);
            if (supervisorInDto) {
                throw new common_1.BadRequestException("L'encadrant est déjà membre du jury automatiquement — retirez-le de la liste");
            }
        }
        const uniqueIds = new Set(dto.members.map((m) => m.teacherId));
        if (uniqueIds.size !== dto.members.length) {
            throw new common_1.BadRequestException("Un enseignant ne peut avoir qu'un seul rôle dans le jury");
        }
        const presidents = dto.members.filter((m) => m.juryRole === 'PRESIDENT');
        if (presidents.length !== 1) {
            throw new common_1.BadRequestException('Le jury doit avoir exactement 1 président');
        }
        if (dto.members.length > MAX_JURY_MEMBERS - 1) {
            throw new common_1.BadRequestException(`Maximum ${MAX_JURY_MEMBERS - 1} membres explicites (encadrant déjà inclus)`);
        }
        const existingMembers = await this.db
            .select()
            .from(jury_schema_1.juryMembers)
            .where((0, drizzle_orm_1.eq)(jury_schema_1.juryMembers.defenseId, defenseId));
        for (const m of existingMembers) {
            if (m.juryRole !== 'ENCADRANT') {
                await this.db.delete(jury_schema_1.juryMembers).where((0, drizzle_orm_1.eq)(jury_schema_1.juryMembers.id, m.id));
            }
        }
        for (const member of dto.members) {
            await this.db.insert(jury_schema_1.juryMembers).values({
                defenseId,
                teacherId: member.teacherId,
                juryRole: member.juryRole,
            });
            const roleLabel = member.juryRole === 'PRESIDENT'
                ? 'Président'
                : member.juryRole === 'RAPPORTEUR'
                    ? 'Rapporteur'
                    : 'Examinateur';
            await this.notifyUser(member.teacherId, 'Désigné membre du jury', `Vous avez été désigné ${roleLabel} pour une soutenance le ${new Date(defense.scheduledAt).toLocaleDateString('fr-FR')}`, defenseId);
            const [teacher] = await this.db
                .select()
                .from(auth_schema_1.users)
                .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, member.teacherId))
                .limit(1);
            if (teacher) {
                await this.mailer.sendMail({
                    to: teacher.email,
                    subject: `SUSTPA — Désigné membre du jury`,
                    html: `
            <p>Bonjour ${teacher.firstName},</p>
            <p>Vous avez été désigné <strong>${roleLabel}</strong> du jury pour la soutenance suivante :</p>
            <table style="border-collapse:collapse;margin:16px 0">
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Projet :</td><td>${project.title}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Date :</td>
                <td>${new Date(defense.scheduledAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Heure :</td>
                <td>${new Date(defense.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Salle :</td><td>${defense.room}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Rôle :</td><td>${roleLabel}</td></tr>
            </table>
          `,
                });
            }
        }
        return {
            message: `Jury constitué — ${dto.members.length} membre(s) affecté(s) + encadrant`,
        };
    }
    async gradeDefense(actor, defenseId, dto) {
        if (!['TEACHER', 'JURY_MEMBER', 'RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Rôle insuffisant');
        }
        const [defense] = await this.db
            .select()
            .from(jury_schema_1.defenses)
            .where((0, drizzle_orm_1.eq)(jury_schema_1.defenses.id, defenseId))
            .limit(1);
        if (!defense)
            throw new common_1.NotFoundException('Soutenance introuvable');
        if (actor.role === 'TEACHER' ||
            actor.role === 'JURY_MEMBER' ||
            actor.role === 'ADMIN') {
            if (actor.role === 'TEACHER' || actor.role === 'JURY_MEMBER') {
                const [juryEntry] = await this.db
                    .select()
                    .from(jury_schema_1.juryMembers)
                    .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(jury_schema_1.juryMembers.defenseId, defenseId), (0, drizzle_orm_1.eq)(jury_schema_1.juryMembers.teacherId, actor.sub)))
                    .limit(1);
                if (!juryEntry || juryEntry.juryRole !== 'PRESIDENT') {
                    throw new common_1.ForbiddenException('Seul le président du jury peut saisir la note finale');
                }
            }
            await this.db
                .update(jury_schema_1.defenses)
                .set({
                finalGrade: dto.grade,
                remarks: dto.grade !== undefined ? dto.remarks : undefined,
                updatedAt: new Date(),
            })
                .where((0, drizzle_orm_1.eq)(jury_schema_1.defenses.id, defenseId));
            const [project] = await this.db
                .select()
                .from(projects_schema_1.projects)
                .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, defense.projectId))
                .limit(1);
            if (project) {
                await this.db
                    .update(projects_schema_1.projects)
                    .set({ status: 'SOUTENU', updatedAt: new Date() })
                    .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, defense.projectId));
                await this.notifyUser(project.studentId, 'Note de soutenance disponible', `Votre note finale officielle est : ${dto.grade}/20`, defenseId, 'VALIDATION');
            }
            return { message: 'Note finale enregistrée' };
        }
        throw new common_1.ForbiddenException('Rôle insuffisant');
    }
};
exports.DefenseService = DefenseService;
exports.DefenseService = DefenseService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase,
        config_1.ConfigService,
        mailer_1.MailerService,
        notifications_service_1.NotificationsService,
        notifications_gateway_1.NotificationsGateway])
], DefenseService);
//# sourceMappingURL=defense.service.js.map