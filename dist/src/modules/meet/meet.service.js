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
exports.MeetService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mailer_1 = require("@nestjs-modules/mailer");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const uuid_1 = require("uuid");
const database_module_1 = require("../../database/database.module");
const communications_schema_1 = require("../../database/schemas/communications.schema");
const projects_schema_1 = require("../../database/schemas/projects.schema");
const auth_schema_1 = require("../../database/schemas/auth.schema");
const notifications_service_1 = require("../notifications/notifications.service");
const notifications_gateway_1 = require("../notifications/notifications.gateway");
function generateMeetLink(sessionId) {
    const token = (0, uuid_1.v4)().replace(/-/g, '').substring(0, 12);
    return `https://meet.jit.si/SUSTPA-${token}-${sessionId.substring(0, 8)}`;
}
const TEACHER_ROLES = ['TEACHER', 'RESPONSIBLE'];
let MeetService = class MeetService {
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
    async notifyUser(userId, title, message, entityId) {
        const notif = await this.notifService.create({
            userId,
            title,
            message,
            type: 'MEET',
            entityType: 'meet_session',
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
    async createSession(actor, dto) {
        if (!TEACHER_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException('Seuls les encadrants peuvent créer des sessions');
        }
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, dto.projectId))
            .limit(1);
        if (!project)
            throw new common_1.NotFoundException('Projet introuvable');
        if (project.supervisorId !== actor.sub) {
            throw new common_1.ForbiddenException("Vous n'êtes pas l'encadrant de ce projet");
        }
        const meetingLink = generateMeetLink((0, uuid_1.v4)());
        const [session] = await this.db
            .insert(communications_schema_1.meetSessions)
            .values({
            projectId: dto.projectId,
            supervisorId: actor.sub,
            studentId: dto.studentId,
            title: dto.title,
            agenda: dto.agenda,
            meetingLink,
            scheduledAt: new Date(dto.scheduledAt),
            durationMin: dto.durationMin,
            isConfirmed: false,
        })
            .returning();
        const [student] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, dto.studentId))
            .limit(1);
        const [supervisor] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, actor.sub))
            .limit(1);
        if (student) {
            await this.notifyUser(student.id, 'Nouvelle session Meet planifiée', `${supervisor?.firstName ?? 'Votre encadrant'} a planifié une session le ${new Date(dto.scheduledAt).toLocaleDateString('fr-FR')} à ${new Date(dto.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`, session.id);
            await this.mailer.sendMail({
                to: student.email,
                subject: `SUSTPA — Session Meet : ${dto.title}`,
                html: `
          <p>Bonjour ${student.firstName},</p>
          <p>Une session de suivi a été planifiée par votre encadrant.</p>
          <table style="border-collapse:collapse;margin:16px 0">
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Titre :</td><td>${dto.title}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Date :</td>
              <td>${new Date(dto.scheduledAt).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Heure :</td>
              <td>${new Date(dto.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Durée :</td><td>${dto.durationMin} minutes</td></tr>
            ${dto.agenda ? `<tr><td style="padding:4px 12px 4px 0;font-weight:600">Ordre du jour :</td><td>${dto.agenda}</td></tr>` : ''}
          </table>
          <a href="${meetingLink}" style="display:inline-block;background:#2563eb;color:white;padding:10px 24px;border-radius:8px;text-decoration:none;font-weight:600">
            Rejoindre la session
          </a>
          <p style="margin-top:16px;font-size:0.85rem;color:#64748b">
            Veuillez confirmer votre disponibilité en vous connectant sur SUSTPA.
          </p>
        `,
            });
        }
        return session;
    }
    async findAllSessions(actor) {
        if (actor.role === 'STUDENT') {
            return this.db
                .select()
                .from(communications_schema_1.meetSessions)
                .where((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.studentId, actor.sub))
                .orderBy((0, drizzle_orm_1.desc)(communications_schema_1.meetSessions.scheduledAt));
        }
        if (actor.role === 'TEACHER') {
            return this.db
                .select()
                .from(communications_schema_1.meetSessions)
                .where((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.supervisorId, actor.sub))
                .orderBy((0, drizzle_orm_1.desc)(communications_schema_1.meetSessions.scheduledAt));
        }
        return this.db
            .select()
            .from(communications_schema_1.meetSessions)
            .orderBy((0, drizzle_orm_1.desc)(communications_schema_1.meetSessions.scheduledAt));
    }
    async findSessionById(actor, id) {
        const [session] = await this.db
            .select()
            .from(communications_schema_1.meetSessions)
            .where((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.id, id))
            .limit(1);
        if (!session)
            throw new common_1.NotFoundException('Session introuvable');
        const isParticipant = session.supervisorId === actor.sub || session.studentId === actor.sub;
        if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role) && !isParticipant) {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        return session;
    }
    async confirmSession(actor, id) {
        if (actor.role !== 'STUDENT') {
            throw new common_1.ForbiddenException("Seul l'étudiant confirme sa disponibilité");
        }
        const [session] = await this.db
            .select()
            .from(communications_schema_1.meetSessions)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.id, id), (0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.studentId, actor.sub)))
            .limit(1);
        if (!session)
            throw new common_1.NotFoundException('Session introuvable ou accès refusé');
        await this.db
            .update(communications_schema_1.meetSessions)
            .set({ isConfirmed: true })
            .where((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.id, id));
        const [student] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, actor.sub))
            .limit(1);
        await this.notifyUser(session.supervisorId, 'Session confirmée', `${student?.firstName ?? "L'étudiant"} a confirmé sa disponibilité pour "${session.title}"`, id);
        return { message: 'Disponibilité confirmée' };
    }
    async submitReport(actor, id, report) {
        if (!TEACHER_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException("Seul l'encadrant peut saisir le compte-rendu");
        }
        if (!report?.trim()) {
            throw new common_1.BadRequestException('Le compte-rendu ne peut pas être vide');
        }
        const [session] = await this.db
            .select()
            .from(communications_schema_1.meetSessions)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.id, id), (0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.supervisorId, actor.sub)))
            .limit(1);
        if (!session)
            throw new common_1.NotFoundException('Session introuvable ou accès refusé');
        const [updated] = await this.db
            .update(communications_schema_1.meetSessions)
            .set({ report, archivedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.id, id))
            .returning();
        await this.notifyUser(session.studentId, 'Compte-rendu disponible', `Le compte-rendu de la session "${session.title}" a été déposé`, id);
        return updated;
    }
    async updateSession(actor, id, dto) {
        if (!TEACHER_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException('Rôle insuffisant');
        }
        const [session] = await this.db
            .select()
            .from(communications_schema_1.meetSessions)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.id, id), (0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.supervisorId, actor.sub)))
            .limit(1);
        if (!session)
            throw new common_1.NotFoundException('Session introuvable ou accès refusé');
        const [updated] = await this.db
            .update(communications_schema_1.meetSessions)
            .set({
            ...dto,
            scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
            durationMin: dto.durationMin ?? undefined,
        })
            .where((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.id, id))
            .returning();
        return updated;
    }
    async deleteSession(actor, id) {
        if (!['TEACHER', 'RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Rôle insuffisant');
        }
        if (actor.role !== 'ADMIN') {
            const [session] = await this.db
                .select()
                .from(communications_schema_1.meetSessions)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.id, id), (0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.supervisorId, actor.sub)))
                .limit(1);
            if (!session)
                throw new common_1.NotFoundException('Session introuvable ou accès refusé');
        }
        await this.db.delete(communications_schema_1.meetSessions).where((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.id, id));
        return { message: 'Session supprimée' };
    }
};
exports.MeetService = MeetService;
exports.MeetService = MeetService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase,
        config_1.ConfigService,
        mailer_1.MailerService,
        notifications_service_1.NotificationsService,
        notifications_gateway_1.NotificationsGateway])
], MeetService);
//# sourceMappingURL=meet.service.js.map