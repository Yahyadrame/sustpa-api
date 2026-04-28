"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeliverablesModule = void 0;
const common_1 = require("@nestjs/common");
const deliverables_controller_1 = require("./deliverables.controller");
const deliverables_service_1 = require("./deliverables.service");
const cloudinary_service_1 = require("./cloudinary.service");
const projects_module_1 = require("../projects/projects.module");
let DeliverablesModule = class DeliverablesModule {
};
exports.DeliverablesModule = DeliverablesModule;
exports.DeliverablesModule = DeliverablesModule = __decorate([
    (0, common_1.Module)({
        imports: [projects_module_1.ProjectsModule],
        controllers: [deliverables_controller_1.DeliverablesController],
        providers: [deliverables_service_1.DeliverablesService, cloudinary_service_1.CloudinaryService],
        exports: [deliverables_service_1.DeliverablesService, cloudinary_service_1.CloudinaryService],
    })
], DeliverablesModule);
//# sourceMappingURL=deliverables.module.js.map