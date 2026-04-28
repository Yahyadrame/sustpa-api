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
exports.NotificationsService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const database_module_1 = require("../../database/database.module");
const communications_schema_1 = require("../../database/schemas/communications.schema");
let NotificationsService = class NotificationsService {
    db;
    constructor(db) {
        this.db = db;
    }
    async create(payload) {
        const [notif] = await this.db
            .insert(communications_schema_1.notifications)
            .values({
            userId: payload.userId,
            title: payload.title,
            message: payload.message,
            type: payload.type,
            entityType: payload.entityType,
            entityId: payload.entityId,
            isRead: false,
        })
            .returning();
        return notif;
    }
    async findAll(actor) {
        return this.db
            .select()
            .from(communications_schema_1.notifications)
            .where((0, drizzle_orm_1.eq)(communications_schema_1.notifications.userId, actor.sub))
            .orderBy((0, drizzle_orm_1.desc)(communications_schema_1.notifications.createdAt))
            .limit(50);
    }
    async countUnread(userId) {
        const [{ value }] = await this.db
            .select({ value: (0, drizzle_orm_1.count)() })
            .from(communications_schema_1.notifications)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(communications_schema_1.notifications.userId, userId), (0, drizzle_orm_1.eq)(communications_schema_1.notifications.isRead, false)));
        return Number(value);
    }
    async markAsRead(actor, id) {
        const [notif] = await this.db
            .select()
            .from(communications_schema_1.notifications)
            .where((0, drizzle_orm_1.eq)(communications_schema_1.notifications.id, id))
            .limit(1);
        if (!notif)
            throw new common_1.NotFoundException('Notification introuvable');
        if (notif.userId !== actor.sub)
            throw new common_1.ForbiddenException('Accès refusé');
        await this.db
            .update(communications_schema_1.notifications)
            .set({ isRead: true })
            .where((0, drizzle_orm_1.eq)(communications_schema_1.notifications.id, id));
        return { message: 'Marquée comme lue' };
    }
    async markAllAsRead(actor) {
        await this.db
            .update(communications_schema_1.notifications)
            .set({ isRead: true })
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(communications_schema_1.notifications.userId, actor.sub), (0, drizzle_orm_1.eq)(communications_schema_1.notifications.isRead, false)));
        return { message: 'Toutes les notifications marquées comme lues' };
    }
    async remove(actor, id) {
        const [notif] = await this.db
            .select()
            .from(communications_schema_1.notifications)
            .where((0, drizzle_orm_1.eq)(communications_schema_1.notifications.id, id))
            .limit(1);
        if (!notif)
            throw new common_1.NotFoundException('Notification introuvable');
        if (notif.userId !== actor.sub)
            throw new common_1.ForbiddenException('Accès refusé');
        await this.db.delete(communications_schema_1.notifications).where((0, drizzle_orm_1.eq)(communications_schema_1.notifications.id, id));
        return { message: 'Notification supprimée' };
    }
};
exports.NotificationsService = NotificationsService;
exports.NotificationsService = NotificationsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase])
], NotificationsService);
//# sourceMappingURL=notifications.service.js.map