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
exports.ProfileService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const database_module_1 = require("../../database/database.module");
const auth_schema_1 = require("../../database/schemas/auth.schema");
const profiles_schema_1 = require("../../database/schemas/profiles.schema");
const cloudinary_service_1 = require("../deliverables/cloudinary.service");
let ProfileService = class ProfileService {
    db;
    cloudinary;
    constructor(db, cloudinary) {
        this.db = db;
        this.cloudinary = cloudinary;
    }
    async getMyProfile(actor) {
        const [user] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, actor.sub))
            .limit(1);
        if (!user)
            throw new common_1.NotFoundException('Utilisateur introuvable');
        const safeUser = Object.fromEntries(Object.entries(user).filter(([key]) => key !== 'passwordHash'));
        let profile = {};
        if (actor.role === 'STUDENT') {
            const [sp] = await this.db
                .select()
                .from(profiles_schema_1.studentProfiles)
                .where((0, drizzle_orm_1.eq)(profiles_schema_1.studentProfiles.userId, actor.sub))
                .limit(1);
            if (sp)
                profile = sp;
        }
        if (['TEACHER', 'RESPONSIBLE', 'JURY_MEMBER'].includes(actor.role)) {
            const [tp] = await this.db
                .select()
                .from(profiles_schema_1.teacherProfiles)
                .where((0, drizzle_orm_1.eq)(profiles_schema_1.teacherProfiles.userId, actor.sub))
                .limit(1);
            if (tp)
                profile = tp;
        }
        return { ...safeUser, profile };
    }
    async updateMyProfile(actor, dto) {
        const userFields = {};
        if (dto.firstName)
            userFields.firstName = dto.firstName;
        if (dto.lastName)
            userFields.lastName = dto.lastName;
        if (Object.keys(userFields).length > 0) {
            await this.db
                .update(auth_schema_1.users)
                .set({ ...userFields, updatedAt: new Date() })
                .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, actor.sub));
        }
        if (actor.role === 'STUDENT') {
            const studentFields = {};
            if (dto.level)
                studentFields.level = dto.level;
            if (dto.field)
                studentFields.field = dto.field;
            if (dto.promotion)
                studentFields.promotion = dto.promotion;
            if (Object.keys(studentFields).length > 0) {
                await this.db
                    .update(profiles_schema_1.studentProfiles)
                    .set(studentFields)
                    .where((0, drizzle_orm_1.eq)(profiles_schema_1.studentProfiles.userId, actor.sub));
            }
        }
        if (['TEACHER', 'RESPONSIBLE'].includes(actor.role)) {
            const teacherFields = {};
            if (dto.grade)
                teacherFields.grade = dto.grade;
            if (dto.specialty)
                teacherFields.specialty = dto.specialty;
            if (dto.department)
                teacherFields.department = dto.department;
            if (dto.maxProjects !== undefined) {
                teacherFields.maxProjects = String(dto.maxProjects);
            }
            if (Object.keys(teacherFields).length > 0) {
                await this.db
                    .update(profiles_schema_1.teacherProfiles)
                    .set(teacherFields)
                    .where((0, drizzle_orm_1.eq)(profiles_schema_1.teacherProfiles.userId, actor.sub));
            }
        }
        return this.getMyProfile(actor);
    }
    async uploadAvatar(actor, file) {
        const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
        if (!ALLOWED.includes(file.mimetype)) {
            throw new common_1.ForbiddenException('Format non autorisé (JPEG, PNG, WebP)');
        }
        if (file.size > 3 * 1024 * 1024) {
            throw new common_1.ForbiddenException('Image trop volumineuse (max 3 Mo)');
        }
        const [existing] = await this.db
            .select({ avatarUrl: auth_schema_1.users.avatarUrl })
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, actor.sub))
            .limit(1);
        if (existing?.avatarUrl) {
            const parts = existing.avatarUrl.split('/');
            const fileWithExt = parts[parts.length - 1];
            const folder = parts[parts.length - 2];
            const publicId = `${folder}/${fileWithExt.split('.')[0]}`;
            await this.cloudinary.deleteFile(publicId).catch(() => {
            });
        }
        const folder = 'sustpa/avatars';
        const filename = `avatar_${actor.sub}_${Date.now()}`;
        const uploaded = await this.cloudinary.uploadBuffer(file.buffer, filename, folder);
        await this.db
            .update(auth_schema_1.users)
            .set({ avatarUrl: uploaded.secure_url, updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, actor.sub));
        return { avatarUrl: uploaded.secure_url };
    }
    async removeAvatar(actor) {
        await this.db
            .update(auth_schema_1.users)
            .set({ avatarUrl: null, updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, actor.sub));
        return { message: 'Avatar supprimé' };
    }
};
exports.ProfileService = ProfileService;
exports.ProfileService = ProfileService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase,
        cloudinary_service_1.CloudinaryService])
], ProfileService);
//# sourceMappingURL=profile.service.js.map