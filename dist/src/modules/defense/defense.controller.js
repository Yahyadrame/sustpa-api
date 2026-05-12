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
exports.DefenseController = void 0;
const common_1 = require("@nestjs/common");
const defense_service_1 = require("./defense.service");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const create_defense_dto_1 = require("./dto/create-defense.dto");
const update_defense_dto_1 = require("./dto/update-defense.dto");
const grade_defense_dto_1 = require("./dto/grade-defense.dto");
const assign_jury_dto_1 = require("./dto/assign-jury.dto");
let DefenseController = class DefenseController {
    defenseService;
    constructor(defenseService) {
        this.defenseService = defenseService;
    }
    createDefense(user, body) {
        const dto = create_defense_dto_1.CreateDefenseSchema.parse(body);
        return this.defenseService.createDefense(user, dto);
    }
    findAll(user) {
        return this.defenseService.findAllDefenses(user);
    }
    findOne(user, id) {
        return this.defenseService.findDefenseById(user, id);
    }
    updateDefense(user, id, body) {
        const dto = update_defense_dto_1.UpdateDefenseSchema.parse(body);
        return this.defenseService.updateDefense(user, id, dto);
    }
    assignJury(user, id, body) {
        const dto = assign_jury_dto_1.AssignJurySchema.parse(body);
        return this.defenseService.assignJury(user, id, dto);
    }
    gradeDefense(user, id, body) {
        const dto = grade_defense_dto_1.GradeDefenseSchema.parse(body);
        return this.defenseService.gradeDefense(user, id, dto);
    }
};
exports.DefenseController = DefenseController;
__decorate([
    (0, common_1.Post)(),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], DefenseController.prototype, "createDefense", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], DefenseController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], DefenseController.prototype, "findOne", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], DefenseController.prototype, "updateDefense", null);
__decorate([
    (0, common_1.Patch)(':id/jury'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], DefenseController.prototype, "assignJury", null);
__decorate([
    (0, common_1.Patch)(':id/grade'),
    (0, roles_decorator_1.Roles)('TEACHER', 'JURY_MEMBER', 'ADMIN'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], DefenseController.prototype, "gradeDefense", null);
exports.DefenseController = DefenseController = __decorate([
    (0, common_1.Controller)('defense'),
    __metadata("design:paramtypes", [defense_service_1.DefenseService])
], DefenseController);
//# sourceMappingURL=defense.controller.js.map