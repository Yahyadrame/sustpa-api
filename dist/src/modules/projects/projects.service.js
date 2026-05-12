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
exports.ProjectsService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const database_module_1 = require("../../database/database.module");
const projects_schema_1 = require("../../database/schemas/projects.schema");
const auth_schema_1 = require("../../database/schemas/auth.schema");
const profiles_schema_1 = require("../../database/schemas/profiles.schema");
const deliverables_schema_1 = require("../../database/schemas/deliverables.schema");
const PROJECT_TYPE_TO_RESPONSIBLE = {
    PFE: 'LICENCE',
    MEMOIRE: 'MASTER',
    THESE: 'DOCTORAL',
};
const RESPONSIBLE_TO_TYPES = {
    LICENCE: ['PFE'],
    MASTER: ['MEMOIRE'],
    DOCTORAL: ['THESE'],
};
const LEVEL_MAP = {
    LICENCE: ['LICENCE_1', 'LICENCE_2', 'LICENCE_3'],
    MASTER: ['MASTER_1', 'MASTER_2'],
    DOCTORAL: ['DOCTORAT'],
};
const SUPERVISOR_ROLES = ['RESPONSIBLE', 'ADMIN'];
const TEACHER_ROLES = ['TEACHER', 'RESPONSIBLE'];
let ProjectsService = class ProjectsService {
    db;
    constructor(db) {
        this.db = db;
    }
    async audit(actorId, action, entityType, entityId, metadata) {
        await this.db.insert(deliverables_schema_1.auditLogs).values({
            actorId,
            action,
            entityType,
            entityId,
            metadata: metadata ? JSON.stringify(metadata) : null,
        });
    }
    async assertResponsibleScope(actorId, projectType) {
        const [profile] = await this.db
            .select({ responsibleLevel: profiles_schema_1.teacherProfiles.responsibleLevel })
            .from(profiles_schema_1.teacherProfiles)
            .where((0, drizzle_orm_1.eq)(profiles_schema_1.teacherProfiles.userId, actorId))
            .limit(1);
        if (!profile?.responsibleLevel) {
            throw new common_1.ForbiddenException('Niveau de responsabilité non défini');
        }
        const requiredLevel = PROJECT_TYPE_TO_RESPONSIBLE[projectType];
        if (profile.responsibleLevel !== requiredLevel) {
            throw new common_1.ForbiddenException(`Ce projet (${projectType}) est géré par le responsable niveau ${requiredLevel}`);
        }
    }
    getProjectType(project) {
        return project.type;
    }
    async getResponsibleAllowedTypes(actorId) {
        const [profile] = await this.db
            .select({ responsibleLevel: profiles_schema_1.teacherProfiles.responsibleLevel })
            .from(profiles_schema_1.teacherProfiles)
            .where((0, drizzle_orm_1.eq)(profiles_schema_1.teacherProfiles.userId, actorId))
            .limit(1);
        if (!profile?.responsibleLevel)
            return [];
        return RESPONSIBLE_TO_TYPES[profile.responsibleLevel] ?? [];
    }
    currentAcademicYear() {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        return month >= 9 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
    }
    async createProject(actor, dto) {
        if (actor.role !== 'STUDENT') {
            throw new common_1.ForbiddenException('Seuls les étudiants peuvent soumettre un projet');
        }
        const existing = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.projects.studentId, actor.sub), (0, drizzle_orm_1.eq)(projects_schema_1.projects.status, 'PROPOSITION')))
            .limit(1);
        if (existing.length > 0) {
            throw new common_1.BadRequestException('Vous avez déjà un projet en attente de validation');
        }
        const [project] = await this.db
            .insert(projects_schema_1.projects)
            .values({ ...dto, studentId: actor.sub, status: 'PROPOSITION' })
            .returning();
        await this.audit(actor.sub, 'PROJECT_CREATED', 'project', project.id);
        return project;
    }
    async updateProject(actor, id, dto) {
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, id))
            .limit(1);
        if (!project)
            throw new common_1.NotFoundException('Projet introuvable');
        if (actor.role === 'STUDENT') {
            if (project.studentId !== actor.sub)
                throw new common_1.ForbiddenException('Accès refusé');
            if (project.status !== 'PROPOSITION') {
                throw new common_1.BadRequestException("Vous ne pouvez modifier un projet qu'en statut PROPOSITION");
            }
        }
        else if (!SUPERVISOR_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException('Rôle insuffisant');
        }
        else if (actor.role === 'RESPONSIBLE') {
            await this.assertResponsibleScope(actor.sub, this.getProjectType(project));
        }
        const [updated] = await this.db
            .update(projects_schema_1.projects)
            .set({ ...dto, updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, id))
            .returning();
        await this.audit(actor.sub, 'PROJECT_UPDATED', 'project', id, {
            changes: dto,
        });
        return updated;
    }
    async findAllProjects(actor) {
        if (actor.role === 'STUDENT') {
            const studentProjects = await this.db
                .select()
                .from(projects_schema_1.projects)
                .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.studentId, actor.sub))
                .orderBy((0, drizzle_orm_1.desc)(projects_schema_1.projects.createdAt));
            return Promise.all(studentProjects.map(async (project) => {
                const projectMilestones = await this.db
                    .select()
                    .from(projects_schema_1.milestones)
                    .where((0, drizzle_orm_1.eq)(projects_schema_1.milestones.projectId, project.id))
                    .orderBy(projects_schema_1.milestones.order);
                return { ...project, milestones: projectMilestones };
            }));
        }
        if (actor.role === 'TEACHER') {
            const teacherProjects = await this.db
                .select()
                .from(projects_schema_1.projects)
                .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.supervisorId, actor.sub))
                .orderBy((0, drizzle_orm_1.desc)(projects_schema_1.projects.createdAt));
            return Promise.all(teacherProjects.map(async (project) => {
                const projectMilestones = await this.db
                    .select()
                    .from(projects_schema_1.milestones)
                    .where((0, drizzle_orm_1.eq)(projects_schema_1.milestones.projectId, project.id))
                    .orderBy(projects_schema_1.milestones.order);
                return { ...project, milestones: projectMilestones };
            }));
        }
        if (actor.role === 'RESPONSIBLE') {
            const [profile] = await this.db
                .select({ responsibleLevel: profiles_schema_1.teacherProfiles.responsibleLevel })
                .from(profiles_schema_1.teacherProfiles)
                .where((0, drizzle_orm_1.eq)(profiles_schema_1.teacherProfiles.userId, actor.sub))
                .limit(1);
            const levels = profile?.responsibleLevel
                ? (LEVEL_MAP[profile.responsibleLevel] ?? [])
                : [];
            if (levels.length === 0)
                return [];
            const eligibleStudents = await this.db
                .select({ userId: profiles_schema_1.studentProfiles.userId })
                .from(profiles_schema_1.studentProfiles)
                .where((0, drizzle_orm_1.inArray)(profiles_schema_1.studentProfiles.level, levels));
            if (eligibleStudents.length === 0)
                return [];
            const eligibleIds = eligibleStudents.map((s) => s.userId);
            return this.db
                .select({
                project: projects_schema_1.projects,
                student: {
                    id: auth_schema_1.users.id,
                    firstName: auth_schema_1.users.firstName,
                    lastName: auth_schema_1.users.lastName,
                    email: auth_schema_1.users.email,
                },
            })
                .from(projects_schema_1.projects)
                .leftJoin(auth_schema_1.users, (0, drizzle_orm_1.eq)(projects_schema_1.projects.studentId, auth_schema_1.users.id))
                .where((0, drizzle_orm_1.inArray)(projects_schema_1.projects.studentId, eligibleIds))
                .orderBy((0, drizzle_orm_1.desc)(projects_schema_1.projects.createdAt));
        }
        return this.db
            .select({
            project: projects_schema_1.projects,
            student: {
                id: auth_schema_1.users.id,
                firstName: auth_schema_1.users.firstName,
                lastName: auth_schema_1.users.lastName,
                email: auth_schema_1.users.email,
            },
        })
            .from(projects_schema_1.projects)
            .leftJoin(auth_schema_1.users, (0, drizzle_orm_1.eq)(projects_schema_1.projects.studentId, auth_schema_1.users.id))
            .orderBy((0, drizzle_orm_1.desc)(projects_schema_1.projects.createdAt));
    }
    async findProjectById(actor, id) {
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, id))
            .limit(1);
        if (!project)
            throw new common_1.NotFoundException('Projet introuvable');
        if (actor.role === 'STUDENT' && project.studentId !== actor.sub)
            throw new common_1.ForbiddenException('Accès refusé');
        if (actor.role === 'TEACHER' && project.supervisorId !== actor.sub)
            throw new common_1.ForbiddenException('Accès refusé');
        const projectMilestones = await this.db
            .select()
            .from(projects_schema_1.milestones)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.milestones.projectId, id))
            .orderBy(projects_schema_1.milestones.order);
        return { ...project, milestones: projectMilestones };
    }
    async reviewProject(actor, id, action, reason) {
        if (!SUPERVISOR_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException('Rôle insuffisant');
        }
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, id))
            .limit(1);
        if (!project)
            throw new common_1.NotFoundException('Projet introuvable');
        if (actor.role === 'RESPONSIBLE') {
            await this.assertResponsibleScope(actor.sub, this.getProjectType(project));
        }
        if (project.status !== 'PROPOSITION') {
            throw new common_1.BadRequestException('Ce projet ne peut plus être examiné');
        }
        if (action === 'REJECT' && !reason) {
            throw new common_1.BadRequestException('Un motif de refus est obligatoire');
        }
        const newStatus = action === 'APPROVE' ? 'EN_COURS' : 'PROPOSITION';
        await this.db
            .update(projects_schema_1.projects)
            .set({
            status: newStatus,
            rejectionReason: action === 'REJECT' ? reason : null,
            updatedAt: new Date(),
        })
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, id));
        await this.audit(actor.sub, `PROJECT_${action}D`, 'project', id, {
            reason,
        });
        return { message: `Projet ${action === 'APPROVE' ? 'validé' : 'refusé'}` };
    }
    async assignSupervisor(actor, projectId, dto) {
        if (!SUPERVISOR_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException('Rôle insuffisant');
        }
        const [profile] = await this.db
            .select()
            .from(profiles_schema_1.teacherProfiles)
            .where((0, drizzle_orm_1.eq)(profiles_schema_1.teacherProfiles.userId, dto.supervisorId))
            .limit(1);
        if (profile) {
            const [{ value: currentLoad }] = await this.db
                .select({ value: (0, drizzle_orm_1.count)() })
                .from(projects_schema_1.projects)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.projects.supervisorId, dto.supervisorId), (0, drizzle_orm_1.eq)(projects_schema_1.projects.status, 'EN_COURS')));
            if (Number(currentLoad) >= Number(profile.maxProjects)) {
                throw new common_1.BadRequestException(`Cet encadrant a atteint son plafond de ${profile.maxProjects} projets`);
            }
        }
        await this.db
            .update(projects_schema_1.projects)
            .set({ supervisorId: dto.supervisorId, updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, projectId));
        await this.audit(actor.sub, 'SUPERVISOR_ASSIGNED', 'project', projectId, {
            supervisorId: dto.supervisorId,
        });
        return { message: 'Encadrant affecté avec succès' };
    }
    async archiveProject(actor, id) {
        if (!SUPERVISOR_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException('Rôle insuffisant');
        }
        await this.db
            .update(projects_schema_1.projects)
            .set({ status: 'ARCHIVE', updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, id));
        await this.audit(actor.sub, 'PROJECT_ARCHIVED', 'project', id);
        return { message: 'Projet archivé' };
    }
    async createMilestone(actor, projectId, dto) {
        if (!TEACHER_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException("Seul l'encadrant peut définir les jalons");
        }
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, projectId))
            .limit(1);
        if (!project)
            throw new common_1.NotFoundException('Projet introuvable');
        if (actor.role === 'RESPONSIBLE') {
            await this.assertResponsibleScope(actor.sub, this.getProjectType(project));
        }
        if (project.supervisorId !== actor.sub) {
            throw new common_1.ForbiddenException("Vous n'êtes pas l'encadrant de ce projet");
        }
        if (dto.isFinal) {
            await this.db
                .update(projects_schema_1.milestones)
                .set({ isFinal: false, updatedAt: new Date() })
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.milestones.projectId, projectId), (0, drizzle_orm_1.eq)(projects_schema_1.milestones.isFinal, true)));
        }
        const [milestone] = await this.db
            .insert(projects_schema_1.milestones)
            .values({
            ...dto,
            projectId,
            dueDate: new Date(dto.dueDate),
            isFinal: dto.isFinal ?? false,
        })
            .returning();
        await this.audit(actor.sub, 'MILESTONE_CREATED', 'milestone', milestone.id, { isFinal: milestone.isFinal });
        return milestone;
    }
    async findMilestonesByProject(_actor, projectId) {
        return this.db
            .select()
            .from(projects_schema_1.milestones)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.milestones.projectId, projectId))
            .orderBy(projects_schema_1.milestones.order);
    }
    async setMilestoneFinal(actor, projectId, milestoneId) {
        if (!TEACHER_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException("Seul l'encadrant peut désigner le jalon final");
        }
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, projectId))
            .limit(1);
        if (!project)
            throw new common_1.NotFoundException('Projet introuvable');
        if (actor.role === 'RESPONSIBLE') {
            await this.assertResponsibleScope(actor.sub, this.getProjectType(project));
        }
        if (project.supervisorId !== actor.sub) {
            throw new common_1.ForbiddenException("Vous n'êtes pas l'encadrant de ce projet");
        }
        const [milestone] = await this.db
            .select()
            .from(projects_schema_1.milestones)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.milestones.id, milestoneId), (0, drizzle_orm_1.eq)(projects_schema_1.milestones.projectId, projectId)))
            .limit(1);
        if (!milestone)
            throw new common_1.NotFoundException('Jalon introuvable');
        await this.db
            .update(projects_schema_1.milestones)
            .set({ isFinal: false, updatedAt: new Date() })
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.milestones.projectId, projectId), (0, drizzle_orm_1.eq)(projects_schema_1.milestones.isFinal, true)));
        const [updated] = await this.db
            .update(projects_schema_1.milestones)
            .set({ isFinal: true, updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(projects_schema_1.milestones.id, milestoneId))
            .returning();
        await this.audit(actor.sub, 'MILESTONE_SET_FINAL', 'milestone', milestoneId, { projectId });
        return updated;
    }
    async checkAndSubmitProject(projectId, milestoneId) {
        const [milestone] = await this.db
            .select()
            .from(projects_schema_1.milestones)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.milestones.id, milestoneId), (0, drizzle_orm_1.eq)(projects_schema_1.milestones.projectId, projectId), (0, drizzle_orm_1.eq)(projects_schema_1.milestones.isFinal, true)))
            .limit(1);
        if (!milestone)
            return;
        const [project] = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, projectId), (0, drizzle_orm_1.eq)(projects_schema_1.projects.status, 'EN_COURS')))
            .limit(1);
        if (!project)
            return;
        await this.db
            .update(projects_schema_1.projects)
            .set({ status: 'SOUMIS', updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, projectId));
        await this.db.insert(deliverables_schema_1.auditLogs).values({
            actorId: project.studentId,
            action: 'PROJECT_SUBMITTED',
            entityType: 'project',
            entityId: projectId,
            metadata: JSON.stringify({
                milestoneId,
                triggeredBy: 'deliverable_approved',
            }),
        });
    }
    async createSubject(actor, dto) {
        const allowed = ['TEACHER', 'RESPONSIBLE', 'STUDENT'];
        if (!allowed.includes(actor.role)) {
            throw new common_1.ForbiddenException('Rôle insuffisant pour proposer un sujet');
        }
        const isStudent = actor.role === 'STUDENT';
        if (isStudent && !dto.supervisorId) {
            throw new common_1.BadRequestException('Vous devez choisir un encadrant pour votre sujet');
        }
        if (isStudent && dto.supervisorId) {
            const [supervisor] = await this.db
                .select({ id: auth_schema_1.users.id, role: auth_schema_1.users.role })
                .from(auth_schema_1.users)
                .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, dto.supervisorId))
                .limit(1);
            if (!supervisor)
                throw new common_1.NotFoundException('Encadrant introuvable');
            if (!['TEACHER', 'RESPONSIBLE'].includes(supervisor.role)) {
                throw new common_1.BadRequestException("L'encadrant désigné doit être un enseignant");
            }
        }
        const supervisorId = isStudent ? dto.supervisorId : actor.sub;
        const [subject] = await this.db
            .insert(projects_schema_1.projectSubjects)
            .values({
            title: dto.title,
            description: dto.description,
            type: dto.type,
            supervisorId,
            proposedByStudentId: isStudent ? actor.sub : null,
            validationStatus: 'PENDING_VALIDATION',
            isAvailable: false,
        })
            .returning();
        await this.audit(actor.sub, isStudent ? 'SUBJECT_PROPOSED_BY_STUDENT' : 'SUBJECT_CREATED', 'subject', subject.id);
        return subject;
    }
    async findAllSubjects(actor) {
        const subjects = await this.db
            .select()
            .from(projects_schema_1.projectSubjects)
            .orderBy((0, drizzle_orm_1.desc)(projects_schema_1.projectSubjects.createdAt));
        return subjects.filter((s) => {
            if (s.validationStatus === 'CLOSED')
                return true;
            if (s.proposedByStudentId === actor.sub || s.supervisorId === actor.sub)
                return true;
            if (s.validationStatus === 'REJECTED')
                return false;
            if (actor.role === 'STUDENT')
                return s.validationStatus === 'VALIDATED';
            if (actor.role === 'TEACHER')
                return s.supervisorId === actor.sub;
            if (actor.role === 'RESPONSIBLE')
                return true;
            return true;
        });
    }
    async deleteSubject(actor, subjectId) {
        const [subject] = await this.db
            .select()
            .from(projects_schema_1.projectSubjects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.id, subjectId))
            .limit(1);
        if (!subject)
            throw new common_1.NotFoundException('Sujet introuvable');
        const isOwner = subject.proposedByStudentId === actor.sub ||
            subject.supervisorId === actor.sub;
        if (!isOwner && actor.role !== 'ADMIN')
            throw new common_1.ForbiddenException('Accès refusé');
        if (subject.validationStatus !== 'REJECTED') {
            throw new common_1.BadRequestException('Seuls les sujets refusés peuvent être supprimés');
        }
        await this.db
            .delete(projects_schema_1.projectSubjects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.id, subjectId));
        await this.audit(actor.sub, 'SUBJECT_DELETED', 'subject', subjectId);
        return { message: 'Sujet supprimé' };
    }
    async findPendingSubjects(actor) {
        if (actor.role !== 'RESPONSIBLE') {
            throw new common_1.ForbiddenException('Réservé au responsable de département');
        }
        const allowedTypes = await this.getResponsibleAllowedTypes(actor.sub);
        if (allowedTypes.length === 0)
            return [];
        return this.db
            .select({
            subject: projects_schema_1.projectSubjects,
            proposedBy: {
                id: auth_schema_1.users.id,
                firstName: auth_schema_1.users.firstName,
                lastName: auth_schema_1.users.lastName,
                email: auth_schema_1.users.email,
            },
        })
            .from(projects_schema_1.projectSubjects)
            .leftJoin(auth_schema_1.users, (0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.proposedByStudentId, auth_schema_1.users.id))
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.validationStatus, 'PENDING_VALIDATION'), (0, drizzle_orm_1.inArray)(projects_schema_1.projectSubjects.type, allowedTypes)))
            .orderBy((0, drizzle_orm_1.desc)(projects_schema_1.projectSubjects.createdAt));
    }
    async validateSubject(actor, subjectId, payload) {
        if (actor.role !== 'RESPONSIBLE') {
            throw new common_1.ForbiddenException('Seul le responsable de département peut valider les sujets');
        }
        const [subject] = await this.db
            .select()
            .from(projects_schema_1.projectSubjects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.id, subjectId))
            .limit(1);
        if (!subject)
            throw new common_1.NotFoundException('Sujet introuvable');
        if (subject.validationStatus !== 'PENDING_VALIDATION') {
            throw new common_1.BadRequestException('Ce sujet a déjà été traité');
        }
        await this.assertResponsibleScope(actor.sub, subject.type);
        if (payload.action === 'REJECT') {
            if (!payload.reason) {
                throw new common_1.BadRequestException('Un motif de refus est obligatoire');
            }
            await this.db
                .update(projects_schema_1.projectSubjects)
                .set({
                validationStatus: 'REJECTED',
                rejectionReason: payload.reason,
                isAvailable: false,
                updatedAt: new Date(),
            })
                .where((0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.id, subjectId));
            await this.audit(actor.sub, 'SUBJECT_REJECTED', 'subject', subjectId, {
                reason: payload.reason,
            });
            return { message: 'Sujet refusé' };
        }
        const finalSupervisorId = payload.supervisorId ?? subject.supervisorId;
        const [supervisorProfile] = await this.db
            .select()
            .from(profiles_schema_1.teacherProfiles)
            .where((0, drizzle_orm_1.eq)(profiles_schema_1.teacherProfiles.userId, finalSupervisorId))
            .limit(1);
        if (supervisorProfile) {
            const [{ value: currentLoad }] = await this.db
                .select({ value: (0, drizzle_orm_1.count)() })
                .from(projects_schema_1.projects)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.projects.supervisorId, finalSupervisorId), (0, drizzle_orm_1.eq)(projects_schema_1.projects.status, 'EN_COURS')));
            if (Number(currentLoad) >= Number(supervisorProfile.maxProjects)) {
                throw new common_1.BadRequestException(`Cet encadrant a atteint son plafond de ${supervisorProfile.maxProjects} projets`);
            }
        }
        if (subject.proposedByStudentId) {
            const [newProject] = await this.db
                .insert(projects_schema_1.projects)
                .values({
                title: subject.title,
                description: subject.description,
                type: subject.type,
                studentId: subject.proposedByStudentId,
                supervisorId: finalSupervisorId,
                status: 'EN_COURS',
                academicYear: this.currentAcademicYear(),
            })
                .returning();
            await this.db
                .update(projects_schema_1.projectSubjects)
                .set({
                validationStatus: 'CLOSED',
                isAvailable: false,
                supervisorId: finalSupervisorId,
                updatedAt: new Date(),
            })
                .where((0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.id, subjectId));
            await this.audit(actor.sub, 'PROJECT_AUTO_CREATED_FROM_STUDENT_SUBJECT', 'project', newProject.id, { subjectId });
            await this.audit(actor.sub, 'SUBJECT_VALIDATED_CLOSED', 'subject', subjectId, {
                supervisorId: finalSupervisorId,
            });
            return { message: 'Sujet validé et projet créé automatiquement' };
        }
        await this.db
            .update(projects_schema_1.projectSubjects)
            .set({
            validationStatus: 'VALIDATED',
            isAvailable: true,
            supervisorId: finalSupervisorId,
            updatedAt: new Date(),
        })
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.id, subjectId));
        await this.audit(actor.sub, 'SUBJECT_VALIDATED', 'subject', subjectId, {
            supervisorId: finalSupervisorId,
        });
        return { message: 'Sujet validé et disponible pour candidature' };
    }
    async findSubjectById(id) {
        const [subject] = await this.db
            .select()
            .from(projects_schema_1.projectSubjects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.id, id))
            .limit(1);
        if (!subject)
            throw new common_1.NotFoundException('Sujet introuvable');
        const [supervisor] = subject.supervisorId
            ? await this.db
                .select({
                firstName: auth_schema_1.users.firstName,
                lastName: auth_schema_1.users.lastName,
                email: auth_schema_1.users.email,
            })
                .from(auth_schema_1.users)
                .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, subject.supervisorId))
                .limit(1)
            : [undefined];
        const applications = await this.db
            .select({
            id: projects_schema_1.subjectApplications.id,
            subjectId: projects_schema_1.subjectApplications.subjectId,
            studentId: projects_schema_1.subjectApplications.studentId,
            message: projects_schema_1.subjectApplications.message,
            status: projects_schema_1.subjectApplications.status,
            createdAt: projects_schema_1.subjectApplications.createdAt,
            student: {
                firstName: auth_schema_1.users.firstName,
                lastName: auth_schema_1.users.lastName,
                email: auth_schema_1.users.email,
            },
        })
            .from(projects_schema_1.subjectApplications)
            .leftJoin(auth_schema_1.users, (0, drizzle_orm_1.eq)(projects_schema_1.subjectApplications.studentId, auth_schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(projects_schema_1.subjectApplications.subjectId, id));
        return { ...subject, supervisor: supervisor ?? null, applications };
    }
    async applyToSubject(actor, dto) {
        if (actor.role !== 'STUDENT') {
            throw new common_1.ForbiddenException('Seuls les étudiants peuvent postuler');
        }
        const [subject] = await this.db
            .select()
            .from(projects_schema_1.projectSubjects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.id, dto.subjectId))
            .limit(1);
        if (!subject)
            throw new common_1.NotFoundException('Sujet introuvable');
        if (subject.validationStatus !== 'VALIDATED' || !subject.isAvailable) {
            throw new common_1.BadRequestException("Ce sujet n'est pas disponible");
        }
        const [existing] = await this.db
            .select()
            .from(projects_schema_1.subjectApplications)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.subjectApplications.subjectId, dto.subjectId), (0, drizzle_orm_1.eq)(projects_schema_1.subjectApplications.studentId, actor.sub)))
            .limit(1);
        if (existing)
            throw new common_1.BadRequestException('Vous avez déjà postulé à ce sujet');
        const [application] = await this.db
            .insert(projects_schema_1.subjectApplications)
            .values({
            subjectId: dto.subjectId,
            studentId: actor.sub,
            message: dto.message,
            status: 'PENDING',
        })
            .returning();
        await this.audit(actor.sub, 'APPLICATION_SUBMITTED', 'application', application.id);
        return application;
    }
    async reviewApplication(actor, applicationId, dto) {
        if (!TEACHER_ROLES.includes(actor.role)) {
            throw new common_1.ForbiddenException('Rôle insuffisant');
        }
        const [application] = await this.db
            .select()
            .from(projects_schema_1.subjectApplications)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.subjectApplications.id, applicationId))
            .limit(1);
        if (!application)
            throw new common_1.NotFoundException('Candidature introuvable');
        if (actor.role === 'TEACHER') {
            const [subject] = await this.db
                .select()
                .from(projects_schema_1.projectSubjects)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.id, application.subjectId), (0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.supervisorId, actor.sub)))
                .limit(1);
            if (!subject)
                throw new common_1.ForbiddenException('Ce sujet ne vous appartient pas');
        }
        await this.db
            .update(projects_schema_1.subjectApplications)
            .set({ status: dto.status })
            .where((0, drizzle_orm_1.eq)(projects_schema_1.subjectApplications.id, applicationId));
        if (dto.status === 'ACCEPTED') {
            const [subject] = await this.db
                .select()
                .from(projects_schema_1.projectSubjects)
                .where((0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.id, application.subjectId))
                .limit(1);
            if (subject) {
                await this.db.insert(projects_schema_1.projects).values({
                    title: subject.title,
                    description: subject.description,
                    type: subject.type,
                    studentId: application.studentId,
                    supervisorId: subject.supervisorId,
                    status: 'EN_COURS',
                    academicYear: this.currentAcademicYear(),
                });
                await this.db
                    .update(projects_schema_1.projectSubjects)
                    .set({
                    isAvailable: false,
                    validationStatus: 'CLOSED',
                    updatedAt: new Date(),
                })
                    .where((0, drizzle_orm_1.eq)(projects_schema_1.projectSubjects.id, application.subjectId));
            }
        }
        await this.audit(actor.sub, `APPLICATION_${dto.status}`, 'application', applicationId);
        return {
            message: `Candidature ${dto.status === 'ACCEPTED' ? 'acceptée' : 'refusée'}`,
        };
    }
    async getMyApplications(actor) {
        if (actor.role !== 'STUDENT')
            throw new common_1.ForbiddenException('Accès réservé aux étudiants');
        return this.db
            .select()
            .from(projects_schema_1.subjectApplications)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.subjectApplications.studentId, actor.sub))
            .orderBy((0, drizzle_orm_1.desc)(projects_schema_1.subjectApplications.createdAt));
    }
};
exports.ProjectsService = ProjectsService;
exports.ProjectsService = ProjectsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase])
], ProjectsService);
//# sourceMappingURL=projects.service.js.map