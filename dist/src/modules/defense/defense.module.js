"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DefenseModule = void 0;
const common_1 = require("@nestjs/common");
const defense_controller_1 = require("./defense.controller");
const defense_service_1 = require("./defense.service");
const defense_minutes_controller_1 = require("./defense-minutes.controller");
const defense_minutes_service_1 = require("./defense-minutes.service");
const notifications_module_1 = require("../notifications/notifications.module");
let DefenseModule = class DefenseModule {
};
exports.DefenseModule = DefenseModule;
exports.DefenseModule = DefenseModule = __decorate([
    (0, common_1.Module)({
        imports: [notifications_module_1.NotificationsModule],
        controllers: [defense_controller_1.DefenseController, defense_minutes_controller_1.DefenseMinutesController],
        providers: [defense_service_1.DefenseService, defense_minutes_service_1.DefenseMinutesService],
        exports: [defense_service_1.DefenseService, defense_minutes_service_1.DefenseMinutesService],
    })
], DefenseModule);
//# sourceMappingURL=defense.module.js.map