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
exports.ReportingService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const database_module_1 = require("../../database/database.module");
const projects_schema_1 = require("../../database/schemas/projects.schema");
const auth_schema_1 = require("../../database/schemas/auth.schema");
const deliverables_schema_1 = require("../../database/schemas/deliverables.schema");
const jury_schema_1 = require("../../database/schemas/jury.schema");
const communications_schema_1 = require("../../database/schemas/communications.schema");
let ReportingService = class ReportingService {
    db;
    constructor(db) {
        this.db = db;
    }
    async getGlobalStats(actor) {
        if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        const [totalProjects] = await this.db.select({ v: (0, drizzle_orm_1.count)() }).from(projects_schema_1.projects);
        const [totalStudents] = await this.db
            .select({ v: (0, drizzle_orm_1.count)() })
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.role, 'STUDENT'));
        const [totalTeachers] = await this.db
            .select({ v: (0, drizzle_orm_1.count)() })
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.role, 'TEACHER'));
        const [totalDeliveries] = await this.db
            .select({ v: (0, drizzle_orm_1.count)() })
            .from(deliverables_schema_1.deliverables);
        const [totalSessions] = await this.db
            .select({ v: (0, drizzle_orm_1.count)() })
            .from(communications_schema_1.meetSessions);
        const [totalDefenses] = await this.db.select({ v: (0, drizzle_orm_1.count)() }).from(jury_schema_1.defenses);
        const statusCounts = await Promise.all(['PROPOSITION', 'EN_COURS', 'SOUMIS', 'SOUTENU', 'ARCHIVE'].map(async (status) => {
            const [{ v }] = await this.db
                .select({ v: (0, drizzle_orm_1.count)() })
                .from(projects_schema_1.projects)
                .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.status, status));
            return { status, count: Number(v) };
        }));
        const typeCounts = await Promise.all(['PFE', 'MEMOIRE', 'THESE'].map(async (type) => {
            const [{ v }] = await this.db
                .select({ v: (0, drizzle_orm_1.count)() })
                .from(projects_schema_1.projects)
                .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.type, type));
            return { type, count: Number(v) };
        }));
        const deliverableStats = await Promise.all(['PENDING', 'APPROVED', 'REVISION_REQUESTED'].map(async (status) => {
            const [{ v }] = await this.db
                .select({ v: (0, drizzle_orm_1.count)() })
                .from(deliverables_schema_1.deliverables)
                .where((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.status, status));
            return { status, count: Number(v) };
        }));
        const totalD = Number(totalDeliveries.v);
        const approvedD = deliverableStats.find((d) => d.status === 'APPROVED')?.count ?? 0;
        const validationRate = totalD > 0 ? Math.round((approvedD / totalD) * 100) : 0;
        return {
            overview: {
                totalProjects: Number(totalProjects.v),
                totalStudents: Number(totalStudents.v),
                totalTeachers: Number(totalTeachers.v),
                totalDeliveries: totalD,
                totalSessions: Number(totalSessions.v),
                totalDefenses: Number(totalDefenses.v),
                validationRate,
            },
            byStatus: statusCounts,
            byType: typeCounts,
            deliverables: deliverableStats,
        };
    }
    async getTeacherStats(actor) {
        if (!['TEACHER', 'RESPONSIBLE'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        const myProjects = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.supervisorId, actor.sub))
            .orderBy((0, drizzle_orm_1.desc)(projects_schema_1.projects.updatedAt));
        const myProjectIds = myProjects.map((p) => p.id);
        let pendingCount = 0;
        if (myProjectIds.length > 0) {
            const [{ v }] = await this.db
                .select({ v: (0, drizzle_orm_1.count)() })
                .from(deliverables_schema_1.deliverables)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.status, 'PENDING'), (0, drizzle_orm_1.inArray)(deliverables_schema_1.deliverables.projectId, myProjectIds)));
            pendingCount = Number(v);
        }
        const [{ v: sessionsCount }] = await this.db
            .select({ v: (0, drizzle_orm_1.count)() })
            .from(communications_schema_1.meetSessions)
            .where((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.supervisorId, actor.sub));
        return {
            totalProjects: myProjects.length,
            projectsByStatus: {
                EN_COURS: myProjects.filter((p) => p.status === 'EN_COURS').length,
                SOUMIS: myProjects.filter((p) => p.status === 'SOUMIS').length,
                SOUTENU: myProjects.filter((p) => p.status === 'SOUTENU').length,
            },
            pendingDeliverables: pendingCount,
            totalSessions: Number(sessionsCount),
            recentProjects: myProjects.slice(0, 5),
        };
    }
    async getStudentStats(actor) {
        if (actor.role !== 'STUDENT') {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        const myProjects = await this.db
            .select()
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.studentId, actor.sub));
        const myDeliverables = await this.db
            .select()
            .from(deliverables_schema_1.deliverables)
            .where((0, drizzle_orm_1.eq)(deliverables_schema_1.deliverables.studentId, actor.sub))
            .orderBy((0, drizzle_orm_1.desc)(deliverables_schema_1.deliverables.createdAt));
        const mySessions = await this.db
            .select()
            .from(communications_schema_1.meetSessions)
            .where((0, drizzle_orm_1.eq)(communications_schema_1.meetSessions.studentId, actor.sub))
            .orderBy((0, drizzle_orm_1.desc)(communications_schema_1.meetSessions.scheduledAt));
        const activeProject = myProjects.find((p) => p.status === 'EN_COURS' || p.status === 'SOUMIS');
        let milestoneProgress = { total: 0, completed: 0, overdue: 0 };
        if (activeProject) {
            const projectMilestones = await this.db
                .select()
                .from(projects_schema_1.milestones)
                .where((0, drizzle_orm_1.eq)(projects_schema_1.milestones.projectId, activeProject.id));
            milestoneProgress = {
                total: projectMilestones.length,
                completed: projectMilestones.filter((m) => m.status === 'COMPLETED')
                    .length,
                overdue: projectMilestones.filter((m) => m.status === 'OVERDUE').length,
            };
        }
        return {
            activeProject,
            totalProjects: myProjects.length,
            totalDeliverables: myDeliverables.length,
            deliverablesByStatus: {
                PENDING: myDeliverables.filter((d) => d.status === 'PENDING').length,
                APPROVED: myDeliverables.filter((d) => d.status === 'APPROVED').length,
                REVISION_REQUESTED: myDeliverables.filter((d) => d.status === 'REVISION_REQUESTED').length,
            },
            milestoneProgress,
            upcomingSessions: mySessions
                .filter((s) => new Date(s.scheduledAt) > new Date())
                .slice(0, 3),
            recentDeliverables: myDeliverables.slice(0, 5),
        };
    }
    async exportProjects(actor, filters) {
        if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Accès réservé au responsable');
        }
        const studentAlias = auth_schema_1.users;
        const rows = await this.db
            .select({
            id: projects_schema_1.projects.id,
            title: projects_schema_1.projects.title,
            type: projects_schema_1.projects.type,
            status: projects_schema_1.projects.status,
            academicYear: projects_schema_1.projects.academicYear,
            createdAt: projects_schema_1.projects.createdAt,
            studentFirstName: studentAlias.firstName,
            studentLastName: studentAlias.lastName,
            studentEmail: studentAlias.email,
        })
            .from(projects_schema_1.projects)
            .leftJoin(studentAlias, (0, drizzle_orm_1.eq)(projects_schema_1.projects.studentId, studentAlias.id))
            .orderBy((0, drizzle_orm_1.desc)(projects_schema_1.projects.createdAt));
        return rows.filter((r) => {
            const matchYear = !filters.academicYear || r.academicYear === filters.academicYear;
            const matchType = !filters.type || r.type === filters.type;
            const matchStatus = !filters.status || r.status === filters.status;
            return matchYear && matchType && matchStatus;
        });
    }
};
exports.ReportingService = ReportingService;
exports.ReportingService = ReportingService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase])
], ReportingService);
//# sourceMappingURL=reporting.service.js.map