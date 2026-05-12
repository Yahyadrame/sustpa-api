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
exports.ReportingController = void 0;
const common_1 = require("@nestjs/common");
const reporting_service_1 = require("./reporting.service");
const pv_generator_service_1 = require("./pv-generator.service");
const pdf_generator_service_1 = require("./pdf-generator.service");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const report_filters_dto_1 = require("./dto/report-filters.dto");
let ReportingController = class ReportingController {
    reportingService;
    pvGeneratorService;
    pdfGeneratorService;
    constructor(reportingService, pvGeneratorService, pdfGeneratorService) {
        this.reportingService = reportingService;
        this.pvGeneratorService = pvGeneratorService;
        this.pdfGeneratorService = pdfGeneratorService;
    }
    async generateDynamicPV(defenseId, dto, res) {
        const baseData = await this.pvGeneratorService.getPVData(defenseId);
        const dynamicData = { ...baseData, manualFields: dto.manualFields, theseSpecific: dto.theseSpecific };
        const pdfBuffer = await this.pdfGeneratorService.generateDynamicPV(dynamicData, dto.projectType);
        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="PV_${dto.projectType}_${defenseId}.pdf"`,
            'Content-Length': pdfBuffer.length,
        });
        return new common_1.StreamableFile(pdfBuffer);
    }
    getPVData(defenseId) {
        return this.pvGeneratorService.getPVData(defenseId);
    }
    getGlobalStats(user) {
        return this.reportingService.getGlobalStats(user);
    }
    getTeacherStats(user) {
        return this.reportingService.getTeacherStats(user);
    }
    getStudentStats(user) {
        return this.reportingService.getStudentStats(user);
    }
    exportProjects(user, query) {
        const filters = report_filters_dto_1.ReportFiltersSchema.parse(query);
        return this.reportingService.exportProjects(user, filters);
    }
};
exports.ReportingController = ReportingController;
__decorate([
    (0, common_1.Post)('pv/:defenseId/generate'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN', 'TEACHER'),
    __param(0, (0, common_1.Param)('defenseId')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], ReportingController.prototype, "generateDynamicPV", null);
__decorate([
    (0, common_1.Get)('pv/:defenseId'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN', 'TEACHER'),
    __param(0, (0, common_1.Param)('defenseId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ReportingController.prototype, "getPVData", null);
__decorate([
    (0, common_1.Get)('global'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ReportingController.prototype, "getGlobalStats", null);
__decorate([
    (0, common_1.Get)('teacher'),
    (0, roles_decorator_1.Roles)('TEACHER', 'RESPONSIBLE'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ReportingController.prototype, "getTeacherStats", null);
__decorate([
    (0, common_1.Get)('student'),
    (0, roles_decorator_1.Roles)('STUDENT'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ReportingController.prototype, "getStudentStats", null);
__decorate([
    (0, common_1.Get)('export'),
    (0, roles_decorator_1.Roles)('RESPONSIBLE', 'ADMIN'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ReportingController.prototype, "exportProjects", null);
exports.ReportingController = ReportingController = __decorate([
    (0, common_1.Controller)('reporting'),
    __metadata("design:paramtypes", [reporting_service_1.ReportingService,
        pv_generator_service_1.PVGeneratorService,
        pdf_generator_service_1.PDFGeneratorService])
], ReportingController);
//# sourceMappingURL=reporting.controller.js.map