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
exports.ProjectsController = void 0;
const common_1 = require("@nestjs/common");
const projects_service_1 = require("./projects.service");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const create_project_dto_1 = require("./dto/create-project.dto");
const create_subject_dto_1 = require("./dto/create-subject.dto");
const apply_subject_dto_1 = require("./dto/apply-subject.dto");
const create_milestone_dto_1 = require("./dto/create-milestone.dto");
const assign_supervisor_dto_1 = require("./dto/assign-supervisor.dto");
const review_application_dto_1 = require("./dto/review-application.dto");
const zod_1 = require("zod");
const ValidateSubjectSchema = zod_1.z
    .object({
    action: zod_1.z.enum(['APPROVE', 'REJECT']),
    reason: zod_1.z.string().min(10).optional(),
    supervisorId: zod_1.z.string().uuid().optional(),
})
    .refine((d) => d.action !== 'REJECT' || !!d.reason, {
    message: 'Un motif est obligatoire en cas de refus',
    path: ['reason'],
});
let ProjectsController = class ProjectsController {
    projectsService;
    constructor(projectsService) {
        this.projectsService = projectsService;
    }
    createSubject(user, body) {
        const dto = create_subject_dto_1.CreateSubjectSchema.parse(body);
        return this.projectsService.createSubject(user, dto);
    }
    findAllSubjects(user) {
        return this.projectsService.findAllSubjects(user);
    }
    findPendingSubjects(user) {
        return this.projectsService.findPendingSubjects(user);
    }
    getMyApplications(user) {
        return this.projectsService.getMyApplications(user);
    }
    applyToSubject(user, body) {
        const dto = apply_subject_dto_1.ApplySubjectSchema.parse(body);
        return this.projectsService.applyToSubject(user, dto);
    }
    reviewApplication(user, id, body) {
        const dto = review_application_dto_1.ReviewApplicationSchema.parse(body);
        return this.projectsService.reviewApplication(user, id, dto);
    }
    findSubject(id) {
        return this.projectsService.findSubjectById(id);
    }
    deleteSubject(user, id) {
        return this.projectsService.deleteSubject(user, id);
    }
    validateSubject(user, id, body) {
        const payload = ValidateSubjectSchema.parse(body);
        return this.projectsService.validateSubject(user, id, payload);
    }
    createProject(user, body) {
        const dto = create_project_dto_1.CreateProjectSchema.parse(body);
        return this.projectsService.createProject(user, dto);
    }
    findAllProjects(user) {
        return this.projectsService.findAllProjects(user);
    }
    findProject(user, id) {
        return this.projectsService.findProjectById(user, id);
    }
    approveProject(user, id) {
        return this.projectsService.reviewProject(user, id, 'APPROVE');
    }
    rejectProject(user, id, body) {
        return this.projectsService.reviewProject(user, id, 'REJECT', body.reason);
    }
    assignSupervisor(user, id, body) {
        const dto = assign_supervisor_dto_1.AssignSupervisorSchema.parse(body);
        return this.projectsService.assignSupervisor(user, id, dto);
    }
    archiveProject(user, id) {
        return this.projectsService.archiveProject(user, id);
    }
    createMilestone(user, id, body) {
        const dto = create_milestone_dto_1.CreateMilestoneSchema.parse(body);
        return this.projectsService.createMilestone(user, id, dto);
    }
    findMilestones(user, id) {
        return this.projectsService.findMilestonesByProject(user, id);
    }
    setMilestoneFinal(user, projectId, milestoneId) {
        return this.projectsService.setMilestoneFinal(user, projectId, milestoneId);
    }
};
exports.ProjectsController = ProjectsController;
__decorate([
    (0, common_1.Post)('subjects'),
    (0, roles_decorator_1.Roles)('TEACHER', 'RESPONSIBLE', 'STUDENT'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "createSubject", null);
__decorate([
    (0, common_1.Get)('subjects/all'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "findAllSubjects", null);
__decorate([
    (0, common_1.Get)('subjects/pending'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "findPendingSubjects", null);
__decorate([
    (0, common_1.Get)('applications/mine'),
    (0, roles_decorator_1.Roles)('STUDENT'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "getMyApplications", null);
__decorate([
    (0, common_1.Post)('applications/apply'),
    (0, roles_decorator_1.Roles)('STUDENT'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "applyToSubject", null);
__decorate([
    (0, common_1.Patch)('applications/:id/review'),
    (0, roles_decorator_1.Roles)('TEACHER', 'RESPONSIBLE'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "reviewApplication", null);
__decorate([
    (0, common_1.Get)('subjects/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "findSubject", null);
__decorate([
    (0, common_1.Delete)('subjects/:id'),
    (0, roles_decorator_1.Roles)('TEACHER', 'RESPONSIBLE', 'STUDENT'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "deleteSubject", null);
__decorate([
    (0, common_1.Patch)('subjects/:id/validate'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "validateSubject", null);
__decorate([
    (0, common_1.Post)(),
    (0, roles_decorator_1.Roles)('STUDENT'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "createProject", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "findAllProjects", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "findProject", null);
__decorate([
    (0, common_1.Patch)(':id/approve'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "approveProject", null);
__decorate([
    (0, common_1.Patch)(':id/reject'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "rejectProject", null);
__decorate([
    (0, common_1.Patch)(':id/assign-supervisor'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "assignSupervisor", null);
__decorate([
    (0, common_1.Patch)(':id/archive'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "archiveProject", null);
__decorate([
    (0, common_1.Post)(':id/milestones'),
    (0, roles_decorator_1.Roles)('TEACHER', 'RESPONSIBLE'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "createMilestone", null);
__decorate([
    (0, common_1.Get)(':id/milestones'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "findMilestones", null);
__decorate([
    (0, common_1.Patch)(':id/milestones/:milestoneId/set-final'),
    (0, roles_decorator_1.Roles)('TEACHER', 'RESPONSIBLE'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Param)('milestoneId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], ProjectsController.prototype, "setMilestoneFinal", null);
exports.ProjectsController = ProjectsController = __decorate([
    (0, common_1.Controller)('projects'),
    __metadata("design:paramtypes", [projects_service_1.ProjectsService])
], ProjectsController);
//# sourceMappingURL=projects.controller.js.map