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
exports.DefenseMinutesController = void 0;
const common_1 = require("@nestjs/common");
const defense_minutes_service_1 = require("./defense-minutes.service");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
let DefenseMinutesController = class DefenseMinutesController {
    defenseMinutesService;
    constructor(defenseMinutesService) {
        this.defenseMinutesService = defenseMinutesService;
    }
    generateMinutes(user, id) {
        return this.defenseMinutesService.generateMinutes(user, id);
    }
    async streamMinutes(user, id, res) {
        const file = await this.defenseMinutesService.streamMinutes(user, id);
        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="pv_soutenance_${id}.pdf"`,
        });
        return file;
    }
};
exports.DefenseMinutesController = DefenseMinutesController;
__decorate([
    (0, common_1.Post)(':id/minutes'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN', 'TEACHER'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], DefenseMinutesController.prototype, "generateMinutes", null);
__decorate([
    (0, common_1.Get)(':id/minutes/stream'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN', 'TEACHER', 'JURY_MEMBER'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], DefenseMinutesController.prototype, "streamMinutes", null);
exports.DefenseMinutesController = DefenseMinutesController = __decorate([
    (0, common_1.Controller)('defense'),
    __metadata("design:paramtypes", [defense_minutes_service_1.DefenseMinutesService])
], DefenseMinutesController);
//# sourceMappingURL=defense-minutes.controller.js.map