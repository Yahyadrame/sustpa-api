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
exports.DeliverablesController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const deliverables_service_1 = require("./deliverables.service");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const upload_deliverable_dto_1 = require("./dto/upload-deliverable.dto");
const review_deliverable_dto_1 = require("./dto/review-deliverable.dto");
const add_comment_dto_1 = require("./dto/add-comment.dto");
let DeliverablesController = class DeliverablesController {
    deliverablesService;
    constructor(deliverablesService) {
        this.deliverablesService = deliverablesService;
    }
    uploadDeliverable(user, body, file) {
        if (!file)
            throw new Error('Aucun fichier fourni');
        const dto = upload_deliverable_dto_1.UploadDeliverableSchema.parse(body);
        return this.deliverablesService.uploadDeliverable(user, dto, file);
    }
    findAll(user) {
        return this.deliverablesService.findAllDeliverables(user);
    }
    async streamFile(user, id, res) {
        try {
            await this.deliverablesService.streamFile(user, id, res);
        }
        catch (err) {
            if (!res.headersSent) {
                const status = err instanceof common_1.NotFoundException
                    ? common_1.HttpStatus.NOT_FOUND
                    : err instanceof Error && err.message.includes('refusé')
                        ? common_1.HttpStatus.FORBIDDEN
                        : common_1.HttpStatus.INTERNAL_SERVER_ERROR;
                const message = err instanceof Error ? err.message : 'Erreur interne du serveur';
                res.status(status).json({ message, statusCode: status });
            }
        }
    }
    findOne(user, id) {
        return this.deliverablesService.findDeliverableById(user, id);
    }
    findVersions(user, projectId, milestoneId) {
        return this.deliverablesService.findVersionsByMilestone(user, projectId, milestoneId);
    }
    reviewDeliverable(user, id, body) {
        const dto = review_deliverable_dto_1.ReviewDeliverableSchema.parse(body);
        return this.deliverablesService.reviewDeliverable(user, id, dto);
    }
    addComment(user, id, body) {
        const dto = add_comment_dto_1.AddCommentSchema.parse(body);
        return this.deliverablesService.addComment(user, id, dto);
    }
    getAuditLog(user, id) {
        return this.deliverablesService.getAuditLog(user, id);
    }
};
exports.DeliverablesController = DeliverablesController;
__decorate([
    (0, common_1.Post)(),
    (0, roles_decorator_1.Roles)('STUDENT'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', {
        storage: (0, multer_1.memoryStorage)(),
        limits: { fileSize: 25 * 1024 * 1024 },
    })),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", void 0)
], DeliverablesController.prototype, "uploadDeliverable", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], DeliverablesController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)(':id/stream'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], DeliverablesController.prototype, "streamFile", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], DeliverablesController.prototype, "findOne", null);
__decorate([
    (0, common_1.Get)('project/:projectId/milestone/:milestoneId/versions'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('projectId')),
    __param(2, (0, common_1.Param)('milestoneId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], DeliverablesController.prototype, "findVersions", null);
__decorate([
    (0, common_1.Patch)(':id/review'),
    (0, roles_decorator_1.Roles)('TEACHER', 'RESPONSIBLE'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], DeliverablesController.prototype, "reviewDeliverable", null);
__decorate([
    (0, common_1.Post)(':id/comments'),
    (0, roles_decorator_1.Roles)('TEACHER', 'JURY_MEMBER', 'RESPONSIBLE'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], DeliverablesController.prototype, "addComment", null);
__decorate([
    (0, common_1.Get)(':id/audit'),
    (0, roles_decorator_1.Roles)('TEACHER', 'RESPONSIBLE', 'ADMIN'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], DeliverablesController.prototype, "getAuditLog", null);
exports.DeliverablesController = DeliverablesController = __decorate([
    (0, common_1.Controller)('deliverables'),
    __metadata("design:paramtypes", [deliverables_service_1.DeliverablesService])
], DeliverablesController);
//# sourceMappingURL=deliverables.controller.js.map