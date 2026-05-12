"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeliverablesService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mailer_1 = require("@nestjs-modules/mailer");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const database_module_1 = require("../../database/database.module");
const schema = __importStar(require("../../database/schemas/index"));
const deliverables_schema_1 = require("../../database/schemas/deliverables.schema");
const projects_schema_1 = require("../../database/schemas/projects.schema");
const auth_schema_1 = require("../../database/schemas/auth.schema");
const cloudinary_service_1 = require("./cloudinary.service");
const projects_service_1 = require("../projects/projects.service");
const ALLOWED_MIME_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/zip',
    'application/x-zip-compressed',
];
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
const REVIEWER_ROLES = ['TEACHER', 'RESPONSIBLE'];
const COMMENTER_ROLES = ['TEACHER', 'JURY_MEMBER', 'RESPONSIBLE'];
const AUDIT_ROLES = ['TEACHER', 'RESPONSIBLE', 'ADMIN'];
let DeliverablesService = class DeliverablesService {
    db;
    cloudinary;
    config;
    mailer;
    projectsService;
    constructor(db, cloudinary, config, mailer, projectsService) {
        this.db = db;
        this.cloudinary = cloudinary;
        this.config = config;
        this.mailer = mailer;
        this.projectsService = projectsService;
    }
    async audit(actorId, action, entityId, metadata) {
        await this.db.insert(deliverables_schema_1.auditLogs).values({
            actorId,
            action,
            entityType: 'deliverable',
            entityId,
            metadata: metadata ? JSON.stringify(metadata) : null,
        });
    }
    async getProjectAsSupervisor(projectId, actorId) {
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, projectId), (0, drizzle_orm_1.eq)(projects_schema_1.projects.supervisorId, actorId)))
            .limit(1);
        return project ?? null;
    }
    async uploadDeliverable(actor, dto, file) {
        if (actor.role !== 'STUDENT') {
            throw new common_1.ForbiddenException('Seuls les étudiants peuvent déposer des livrables');
        }
        if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
            throw new common_1.BadRequestException('Format non autorisé. Formats acceptés : PDF, Word, ZIP');
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
            throw new common_1.BadRequestException('Fichier trop volumineux (max 25 Mo)');
        }
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, dto.projectId), (0, drizzle_orm_1.eq)(projects_schema_1.projects.studentId, actor.sub)))
            .limit(1);
        if (!project)
            throw new common_1.NotFoundException('Projet introuvable ou accès refusé');
        const [maxVersionRow] = await this.db
            .select({ v: (0, drizzle_orm_1.max)(deliverables_schema_1.deliverables.version) })
            .from(deliverables_schema_1.deliverables)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.projectId, dto.projectId), (0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.milestoneId, dto.milestoneId)));
        const nextVersion = Number(maxVersionRow?.v ?? 0) + 1;
        const folder = `sustpa/projects/${dto.projectId}/deliverables`;
        const baseName = file.originalname.replace(/\s+/g, '_');
        const filename = `v${nextVersion}_${Date.now()}_${baseName}`;
        const uploaded = await this.cloudinary.uploadBuffer(file.buffer, filename, folder);
        const [deliverable] = await this.db
            .insert(deliverables_schema_1.deliverables)
            .values({
            milestoneId: dto.milestoneId,
            projectId: dto.projectId,
            studentId: actor.sub,
            title: dto.title,
            version: nextVersion,
            fileUrl: uploaded.secure_url,
            filePublicId: uploaded.public_id,
            fileSize: file.size,
            mimeType: file.mimetype,
            status: 'PENDING',
        })
            .returning();
        await this.audit(actor.sub, 'DELIVERABLE_UPLOADED', deliverable.id, {
            version: nextVersion,
            title: dto.title,
        });
        if (project.supervisorId) {
            const [supervisor] = await this.db
                .select()
                .from(auth_schema_1.users)
                .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, project.supervisorId))
                .limit(1);
            if (supervisor) {
                await this.mailer.sendMail({
                    to: supervisor.email,
                    subject: `SUSTPA — Nouveau livrable : ${dto.title}`,
                    html: `
            <p>Bonjour ${supervisor.firstName},</p>
            <p>Un nouveau livrable a été déposé sur le projet <strong>${project.title}</strong>.</p>
            <p><strong>Livrable :</strong> ${dto.title} (v${nextVersion})</p>
            <a href="${this.config.get('FRONTEND_URL')}/deliverables/${deliverable.id}">
              Voir le livrable
            </a>
          `,
                });
            }
        }
        return deliverable;
    }
    async checkResponsibleAccess(actorId, projectId) {
        const [project] = await this.db
            .select({ type: projects_schema_1.projects.type })
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, projectId))
            .limit(1);
        if (!project)
            return false;
        const [profile] = await this.db
            .select({ responsibleLevel: schema.teacherProfiles.responsibleLevel })
            .from(schema.teacherProfiles)
            .where((0, drizzle_orm_1.eq)(schema.teacherProfiles.userId, actorId))
            .limit(1);
        if (!profile?.responsibleLevel)
            return false;
        const PROJECT_TYPE_TO_RESPONSIBLE = {
            PFE: 'LICENCE',
            MEMOIRE: 'MASTER',
            THESE: 'DOCTORAL',
        };
        return (profile.responsibleLevel === PROJECT_TYPE_TO_RESPONSIBLE[project.type]);
    }
    async findAllDeliverables(actor) {
        if (actor.role === 'STUDENT') {
            return this.db
                .select()
                .from(deliverables_schema_1.deliverables)
                .where((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.studentId, actor.sub))
                .orderBy((0, drizzle_orm_1.desc)(deliverables_schema_1.deliverables.createdAt));
        }
        if (actor.role === 'TEACHER') {
            const supervisedProjects = await this.db
                .select({ id: projects_schema_1.projects.id })
                .from(projects_schema_1.projects)
                .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.supervisorId, actor.sub));
            if (supervisedProjects.length === 0)
                return [];
            const projectIds = supervisedProjects.map((p) => p.id);
            return this.db
                .select()
                .from(deliverables_schema_1.deliverables)
                .where((0, drizzle_orm_1.inArray)(deliverables_schema_1.deliverables.projectId, projectIds))
                .orderBy((0, drizzle_orm_1.desc)(deliverables_schema_1.deliverables.createdAt));
        }
        if (actor.role === 'RESPONSIBLE') {
            const [profile] = await this.db
                .select({ responsibleLevel: schema.teacherProfiles.responsibleLevel })
                .from(schema.teacherProfiles)
                .where((0, drizzle_orm_1.eq)(schema.teacherProfiles.userId, actor.sub))
                .limit(1);
            if (!profile?.responsibleLevel)
                return [];
            const LEVEL_MAP = {
                LICENCE: ['PFE'],
                MASTER: ['MEMOIRE'],
                DOCTORAL: ['THESE'],
            };
            const allowedTypes = (LEVEL_MAP[profile.responsibleLevel] || []);
            const allowedProjects = await this.db
                .select({ id: projects_schema_1.projects.id })
                .from(projects_schema_1.projects)
                .where((0, drizzle_orm_1.inArray)(projects_schema_1.projects.type, allowedTypes));
            const projectIds = allowedProjects.map((p) => p.id);
            if (projectIds.length === 0)
                return [];
            return this.db
                .select()
                .from(deliverables_schema_1.deliverables)
                .where((0, drizzle_orm_1.inArray)(deliverables_schema_1.deliverables.projectId, projectIds))
                .orderBy((0, drizzle_orm_1.desc)(deliverables_schema_1.deliverables.createdAt));
        }
        return this.db
            .select()
            .from(deliverables_schema_1.deliverables)
            .orderBy((0, drizzle_orm_1.desc)(deliverables_schema_1.deliverables.createdAt));
    }
    async findDeliverableById(actor, id) {
        const [deliverable] = await this.db
            .select()
            .from(deliverables_schema_1.deliverables)
            .where((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.id, id))
            .limit(1);
        if (!deliverable)
            throw new common_1.NotFoundException('Livrable introuvable');
        if (actor.role === 'STUDENT' && deliverable.studentId !== actor.sub) {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        if (actor.role === 'TEACHER') {
            const project = await this.getProjectAsSupervisor(deliverable.projectId, actor.sub);
            if (!project)
                throw new common_1.ForbiddenException('Accès refusé');
        }
        if (actor.role === 'RESPONSIBLE') {
            const isAuthorized = await this.checkResponsibleAccess(actor.sub, deliverable.projectId);
            if (!isAuthorized)
                throw new common_1.ForbiddenException('Accès refusé : projet hors de votre domaine');
        }
        const versions = await this.db
            .select()
            .from(deliverables_schema_1.deliverables)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.projectId, deliverable.projectId), (0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.milestoneId, deliverable.milestoneId)))
            .orderBy((0, drizzle_orm_1.desc)(deliverables_schema_1.deliverables.version));
        const reviews = await this.db
            .select()
            .from(deliverables_schema_1.deliverableReviews)
            .where((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverableReviews.deliverableId, id))
            .orderBy((0, drizzle_orm_1.desc)(deliverables_schema_1.deliverableReviews.createdAt));
        return {
            ...deliverable,
            signedUrl: `/api/v1/deliverables/${id}/stream`,
            versions,
            reviews,
        };
    }
    async findVersionsByMilestone(actor, projectId, milestoneId) {
        return this.db
            .select()
            .from(deliverables_schema_1.deliverables)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.projectId, projectId), (0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.milestoneId, milestoneId)))
            .orderBy((0, drizzle_orm_1.desc)(deliverables_schema_1.deliverables.version));
    }
    async reviewDeliverable(actor, id, dto) {
        if (!REVIEWER_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException("Seul l'encadrant peut valider ou réviser un livrable");
        }
        const [deliverable] = await this.db
            .select()
            .from(deliverables_schema_1.deliverables)
            .where((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.id, id))
            .limit(1);
        if (!deliverable)
            throw new common_1.NotFoundException('Livrable introuvable');
        if (deliverable.status === 'APPROVED') {
            throw new common_1.BadRequestException('Ce livrable est déjà approuvé');
        }
        const project = await this.getProjectAsSupervisor(deliverable.projectId, actor.sub);
        if (!project) {
            throw new common_1.ForbiddenException("Vous n'êtes pas l'encadrant de ce projet");
        }
        await this.db.insert(deliverables_schema_1.deliverableReviews).values({
            deliverableId: id,
            reviewerId: actor.sub,
            status: dto.status,
            comment: dto.comment,
        });
        await this.db
            .update(deliverables_schema_1.deliverables)
            .set({ status: dto.status, updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.id, id));
        const [student] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, deliverable.studentId))
            .limit(1);
        if (student) {
            const isApproved = dto.status === 'APPROVED';
            await this.mailer.sendMail({
                to: student.email,
                subject: `SUSTPA — Livrable ${isApproved ? 'approuvé ✅' : 'à réviser 🔄'}`,
                html: `
          <p>Bonjour ${student.firstName},</p>
          <p>Votre livrable <strong>${deliverable.title}</strong> (v${deliverable.version})
             a été <strong>${isApproved ? 'approuvé' : 'retourné pour révision'}</strong>.</p>
          ${dto.comment ? `<p><strong>Commentaire :</strong> ${dto.comment}</p>` : ''}
          <a href="${this.config.get('FRONTEND_URL')}/deliverables/${id}">Voir le livrable</a>
        `,
            });
        }
        await this.audit(actor.sub, `DELIVERABLE_${dto.status}`, id, {
            comment: dto.comment,
        });
        if (dto.status === 'APPROVED') {
            await this.projectsService.checkAndSubmitProject(deliverable.projectId, deliverable.milestoneId);
        }
        return {
            message: dto.status === 'APPROVED' ? 'Livrable approuvé' : 'Révision demandée',
        };
    }
    async addComment(actor, id, dto) {
        if (!COMMENTER_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException('Seul un encadrant ou membre du jury peut annoter un livrable');
        }
        const [deliverable] = await this.db
            .select()
            .from(deliverables_schema_1.deliverables)
            .where((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.id, id))
            .limit(1);
        if (!deliverable)
            throw new common_1.NotFoundException('Livrable introuvable');
        const [review] = await this.db
            .insert(deliverables_schema_1.deliverableReviews)
            .values({
            deliverableId: id,
            reviewerId: actor.sub,
            status: null,
            comment: dto.comment,
        })
            .returning();
        await this.audit(actor.sub, 'COMMENT_ADDED', id, { comment: dto.comment });
        return review;
    }
    async getAuditLog(actor, deliverableId) {
        if (!AUDIT_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        return this.db
            .select()
            .from(deliverables_schema_1.auditLogs)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(deliverables_schema_1.auditLogs.entityType, 'deliverable'), (0, drizzle_orm_1.eq)(deliverables_schema_1.auditLogs.entityId, deliverableId)))
            .orderBy((0, drizzle_orm_1.desc)(deliverables_schema_1.auditLogs.createdAt));
    }
    async streamFile(actor, id, res) {
        const [deliverable] = await this.db
            .select()
            .from(deliverables_schema_1.deliverables)
            .where((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.id, id))
            .limit(1);
        if (!deliverable)
            throw new common_1.NotFoundException('Livrable introuvable');
        if (actor.role === 'STUDENT' && deliverable.studentId !== actor.sub) {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        if (actor.role === 'TEACHER') {
            const project = await this.getProjectAsSupervisor(deliverable.projectId, actor.sub);
            if (!project)
                throw new common_1.ForbiddenException('Accès refusé');
        }
        if (actor.role === 'RESPONSIBLE') {
            const isAuthorized = await this.checkResponsibleAccess(actor.sub, deliverable.projectId);
            if (!isAuthorized)
                throw new common_1.ForbiddenException('Accès refusé : projet hors de votre domaine');
        }
        const { buffer, contentType } = await this.cloudinary.fetchFileBuffer(deliverable.filePublicId, deliverable.fileUrl);
        res.set({
            'Content-Type': contentType || deliverable.mimeType,
            'Content-Disposition': `inline; filename="${encodeURIComponent(deliverable.title)}.pdf"`,
            'Content-Length': String(buffer.length),
            'Cache-Control': 'private, max-age=3600',
        });
        res.end(buffer);
    }
};
exports.DeliverablesService = DeliverablesService;
exports.DeliverablesService = DeliverablesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase,
        cloudinary_service_1.CloudinaryService,
        config_1.ConfigService,
        mailer_1.MailerService,
        projects_service_1.ProjectsService])
], DeliverablesService);
//# sourceMappingURL=deliverables.service.js.map