"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const mailer_1 = require("@nestjs-modules/mailer");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const bcrypt = __importStar(require("bcryptjs"));
const database_module_1 = require("../../database/database.module");
const auth_schema_1 = require("../../database/schemas/auth.schema");
const deliverables_schema_1 = require("../../database/schemas/deliverables.schema");
const profiles_schema_1 = require("../../database/schemas/profiles.schema");
const DEFAULT_PASSWORD = 'password123';
let UsersService = class UsersService {
    db;
    mailer;
    constructor(db, mailer) {
        this.db = db;
        this.mailer = mailer;
    }
    async audit(actorId, action, entityType, entityId, metadata) {
        await this.db.insert(deliverables_schema_1.auditLogs).values({
            actorId,
            action,
            entityType,
            entityId,
            metadata: metadata ? JSON.stringify(metadata) : null,
        });
    }
    async createUser(actor, dto) {
        if (actor.role !== 'ADMIN') {
            throw new common_1.ForbiddenException("Seul l'administrateur peut créer des comptes");
        }
        const [existing] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.email, dto.email))
            .limit(1);
        if (existing) {
            throw new common_1.ConflictException('Un compte avec cet email existe déjà');
        }
        if (dto.role === 'STUDENT') {
            if (!dto.matricule || !dto.level || !dto.field) {
                throw new common_1.BadRequestException('Matricule, niveau et filière sont requis pour un étudiant');
            }
        }
        if (['TEACHER', 'RESPONSIBLE'].includes(dto.role)) {
            if (!dto.grade || !dto.specialty) {
                throw new common_1.BadRequestException('Grade et spécialité sont requis pour un enseignant');
            }
        }
        if (dto.role === 'RESPONSIBLE' && !dto.responsibleLevel) {
            throw new common_1.BadRequestException('Le niveau supervisé est obligatoire pour un responsable');
        }
        const password = await bcrypt.hash(DEFAULT_PASSWORD, 12);
        const [newUser] = await this.db
            .insert(auth_schema_1.users)
            .values({
            firstName: dto.firstName,
            lastName: dto.lastName,
            email: dto.email,
            passwordHash: password,
            role: dto.role,
            isFirstLogin: true,
        })
            .returning();
        if (dto.role === 'STUDENT') {
            await this.db.insert(profiles_schema_1.studentProfiles).values({
                userId: newUser.id,
                matricule: dto.matricule,
                level: dto.level,
                field: dto.field ?? '',
                promotion: dto.promotion ?? '',
            });
        }
        if (['TEACHER', 'RESPONSIBLE', 'JURY_MEMBER'].includes(dto.role)) {
            await this.db.insert(profiles_schema_1.teacherProfiles).values({
                userId: newUser.id,
                grade: dto.grade ?? 'ASSISTANT',
                specialty: dto.specialty ?? '',
                department: dto.department ?? '',
                maxProjects: String(dto.maxProjects ?? '5'),
                responsibleLevel: dto.role === 'RESPONSIBLE'
                    ? dto.responsibleLevel
                    : null,
            });
        }
        await this.audit(actor.sub, 'USER_CREATED', 'user', newUser.id, {
            role: dto.role,
            email: dto.email,
        });
        const { passwordHash: _pwd, ...safeUser } = newUser;
        void _pwd;
        return safeUser;
    }
    async findAllUsers(actor, search) {
        if (!['ADMIN', 'RESPONSIBLE'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        const baseSelect = {
            id: auth_schema_1.users.id,
            firstName: auth_schema_1.users.firstName,
            lastName: auth_schema_1.users.lastName,
            email: auth_schema_1.users.email,
            role: auth_schema_1.users.role,
            isActive: auth_schema_1.users.isActive,
            isFirstLogin: auth_schema_1.users.isFirstLogin,
            avatarUrl: auth_schema_1.users.avatarUrl,
            createdAt: auth_schema_1.users.createdAt,
        };
        if (search) {
            return this.db
                .select(baseSelect)
                .from(auth_schema_1.users)
                .where((0, drizzle_orm_1.or)((0, drizzle_orm_1.ilike)(auth_schema_1.users.firstName, `%${search}%`), (0, drizzle_orm_1.ilike)(auth_schema_1.users.lastName, `%${search}%`), (0, drizzle_orm_1.ilike)(auth_schema_1.users.email, `%${search}%`)))
                .orderBy((0, drizzle_orm_1.desc)(auth_schema_1.users.createdAt));
        }
        return this.db
            .select(baseSelect)
            .from(auth_schema_1.users)
            .orderBy((0, drizzle_orm_1.desc)(auth_schema_1.users.createdAt));
    }
    async findUserById(actor, id) {
        if (!['ADMIN', 'RESPONSIBLE'].includes(actor.role) && actor.sub !== id) {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        const [user] = await this.db
            .select({
            id: auth_schema_1.users.id,
            firstName: auth_schema_1.users.firstName,
            lastName: auth_schema_1.users.lastName,
            email: auth_schema_1.users.email,
            role: auth_schema_1.users.role,
            isActive: auth_schema_1.users.isActive,
            isFirstLogin: auth_schema_1.users.isFirstLogin,
            avatarUrl: auth_schema_1.users.avatarUrl,
            createdAt: auth_schema_1.users.createdAt,
        })
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, id))
            .limit(1);
        if (!user)
            throw new common_1.NotFoundException('Utilisateur introuvable');
        const [studentProfile] = await this.db
            .select()
            .from(profiles_schema_1.studentProfiles)
            .where((0, drizzle_orm_1.eq)(profiles_schema_1.studentProfiles.userId, id))
            .limit(1);
        const [teacherProfile] = await this.db
            .select()
            .from(profiles_schema_1.teacherProfiles)
            .where((0, drizzle_orm_1.eq)(profiles_schema_1.teacherProfiles.userId, id))
            .limit(1);
        return {
            ...user,
            studentProfile: studentProfile ?? null,
            teacherProfile: teacherProfile ?? null,
        };
    }
    async updateUser(actor, id, dto) {
        if (actor.role !== 'ADMIN' && actor.sub !== id) {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        if ((dto.role || dto.isActive !== undefined) && actor.role !== 'ADMIN') {
            throw new common_1.ForbiddenException("Seul l'administrateur peut modifier le rôle");
        }
        const [updated] = await this.db
            .update(auth_schema_1.users)
            .set({ ...dto, updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, id))
            .returning({
            id: auth_schema_1.users.id,
            firstName: auth_schema_1.users.firstName,
            lastName: auth_schema_1.users.lastName,
            email: auth_schema_1.users.email,
            role: auth_schema_1.users.role,
            isActive: auth_schema_1.users.isActive,
        });
        if (!updated)
            throw new common_1.NotFoundException('Utilisateur introuvable');
        return updated;
    }
    async findTeachers(actor) {
        if (!['ADMIN', 'RESPONSIBLE', 'STUDENT'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        const results = await this.db
            .select({
            id: auth_schema_1.users.id,
            firstName: auth_schema_1.users.firstName,
            lastName: auth_schema_1.users.lastName,
            email: auth_schema_1.users.email,
            role: auth_schema_1.users.role,
            grade: profiles_schema_1.teacherProfiles.grade,
            specialty: profiles_schema_1.teacherProfiles.specialty,
            department: profiles_schema_1.teacherProfiles.department,
            maxProjects: profiles_schema_1.teacherProfiles.maxProjects,
            responsibleLevel: profiles_schema_1.teacherProfiles.responsibleLevel,
        })
            .from(auth_schema_1.users)
            .leftJoin(profiles_schema_1.teacherProfiles, (0, drizzle_orm_1.eq)(auth_schema_1.users.id, profiles_schema_1.teacherProfiles.userId))
            .where((0, drizzle_orm_1.or)((0, drizzle_orm_1.eq)(auth_schema_1.users.role, 'TEACHER'), (0, drizzle_orm_1.eq)(auth_schema_1.users.role, 'RESPONSIBLE')))
            .orderBy(auth_schema_1.users.lastName);
        return results;
    }
    async changeUserRole(actor, userId, role, responsibleLevel) {
        if (actor.role !== 'ADMIN') {
            throw new common_1.ForbiddenException("Réservé à l'administrateur");
        }
        if (userId === actor.sub) {
            throw new common_1.ForbiddenException('Vous ne pouvez pas modifier votre propre rôle');
        }
        if (role === 'RESPONSIBLE' && !responsibleLevel) {
            throw new common_1.BadRequestException('Le niveau supervisé est obligatoire pour un responsable');
        }
        const [user] = await this.db
            .select({ id: auth_schema_1.users.id, role: auth_schema_1.users.role, firstName: auth_schema_1.users.firstName })
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, userId))
            .limit(1);
        if (!user)
            throw new common_1.NotFoundException('Utilisateur introuvable');
        await this.db
            .update(auth_schema_1.users)
            .set({
            role: role,
            updatedAt: new Date(),
        })
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, userId));
        if (role === 'RESPONSIBLE' && responsibleLevel) {
            const [existingProfile] = await this.db
                .select()
                .from(profiles_schema_1.teacherProfiles)
                .where((0, drizzle_orm_1.eq)(profiles_schema_1.teacherProfiles.userId, userId))
                .limit(1);
            if (existingProfile) {
                await this.db
                    .update(profiles_schema_1.teacherProfiles)
                    .set({
                    responsibleLevel: responsibleLevel,
                    updatedAt: new Date(),
                })
                    .where((0, drizzle_orm_1.eq)(profiles_schema_1.teacherProfiles.userId, userId));
            }
            else {
                await this.db.insert(profiles_schema_1.teacherProfiles).values({
                    userId,
                    grade: 'ASSISTANT',
                    specialty: '',
                    department: '',
                    maxProjects: '5',
                    responsibleLevel: responsibleLevel,
                });
            }
        }
        await this.audit(actor.sub, 'ROLE_CHANGED', 'user', userId, {
            oldRole: user.role,
            newRole: role,
            responsibleLevel: responsibleLevel ?? null,
        });
        return { message: `Rôle mis à jour : ${role}` };
    }
    async forcePasswordReset(actor, userId) {
        if (actor.role !== 'ADMIN') {
            throw new common_1.ForbiddenException("Réservé à l'administrateur");
        }
        const [user] = await this.db
            .select({ id: auth_schema_1.users.id, email: auth_schema_1.users.email, firstName: auth_schema_1.users.firstName })
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, userId))
            .limit(1);
        if (!user)
            throw new common_1.NotFoundException('Utilisateur introuvable');
        const password = await bcrypt.hash(DEFAULT_PASSWORD, 12);
        await this.db
            .update(auth_schema_1.users)
            .set({
            passwordHash: password,
            isFirstLogin: true,
            updatedAt: new Date(),
        })
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, userId));
        await this.mailer
            .sendMail({
            to: user.email,
            subject: 'SUSTPA — Réinitialisation de mot de passe requise',
            html: `
          <p>Bonjour ${user.firstName},</p>
          <p>L'administrateur a réinitialisé votre mot de passe.</p>
          <p>À votre prochaine connexion, vous serez invité(e) à définir un nouveau mot de passe.</p>
          <p>Votre mot de passe temporaire est : <strong>${DEFAULT_PASSWORD}</strong></p>
          <br/><p>L'équipe SUSTPA</p>
        `,
        })
            .catch(() => null);
        await this.audit(actor.sub, 'PASSWORD_RESET_FORCED', 'user', userId);
        return {
            message: "Réinitialisation forcée. L'utilisateur devra changer son mot de passe.",
        };
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase,
        mailer_1.MailerService])
], UsersService);
//# sourceMappingURL=users.service.js.map