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
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const jwt_1 = require("@nestjs/jwt");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const bcrypt = __importStar(require("bcryptjs"));
const uuid_1 = require("uuid");
const mailer_1 = require("@nestjs-modules/mailer");
const database_module_1 = require("../../database/database.module");
const auth_schema_1 = require("../../database/schemas/auth.schema");
function generateOtpCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}
let AuthService = class AuthService {
    db;
    jwt;
    config;
    mailer;
    constructor(db, jwt, config, mailer) {
        this.db = db;
        this.jwt = jwt;
        this.config = config;
        this.mailer = mailer;
    }
    async login(dto) {
        const [user] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.email, dto.email))
            .limit(1);
        if (!user) {
            throw new common_1.UnauthorizedException('Email ou mot de passe incorrect');
        }
        if (!user.isActive) {
            throw new common_1.UnauthorizedException('Ce compte est désactivé');
        }
        const isValid = await bcrypt.compare(dto.password, user.passwordHash);
        if (!isValid) {
            throw new common_1.UnauthorizedException('Email ou mot de passe incorrect');
        }
        if (user.isFirstLogin) {
            await this.sendOtpCode(user.id, user.email, user.firstName);
        }
        const tokens = await this.generateTokens(user.id, user.email, user.role);
        return {
            ...tokens,
            requiresPasswordChange: user.isFirstLogin,
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
            },
        };
    }
    async sendOtpCode(userId, email, firstName) {
        await this.db
            .delete(auth_schema_1.emailVerificationCodes)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.emailVerificationCodes.userId, userId));
        const code = generateOtpCode();
        const codeHash = await bcrypt.hash(code, 10);
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
        await this.db.insert(auth_schema_1.emailVerificationCodes).values({
            userId,
            codeHash,
            expiresAt,
        });
        await this.mailer.sendMail({
            to: email,
            subject: 'SUSTPA — Code de vérification',
            html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: auto;">
          <h2 style="color: #2563eb;">Vérification de votre identité</h2>
          <p>Bonjour ${firstName},</p>
          <p>Voici votre code de vérification pour sécuriser votre compte SUSTPA :</p>
          <div style="
            background: #f1f5f9;
            border-radius: 12px;
            padding: 24px;
            text-align: center;
            margin: 24px 0;
          ">
            <span style="
              font-size: 36px;
              font-weight: bold;
              letter-spacing: 12px;
              color: #1e293b;
            ">${code}</span>
          </div>
          <p style="color: #64748b; font-size: 14px;">
            Ce code est valable <strong>15 minutes</strong>.<br/>
            Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.
          </p>
          <p>— L'équipe SUSTPA</p>
        </div>
      `,
        });
        return { message: 'Code OTP envoyé par email.' };
    }
    async verifyOtpCode(userId, dto) {
        const [record] = await this.db
            .select()
            .from(auth_schema_1.emailVerificationCodes)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(auth_schema_1.emailVerificationCodes.userId, userId), (0, drizzle_orm_1.gt)(auth_schema_1.emailVerificationCodes.expiresAt, new Date())))
            .limit(1);
        if (!record) {
            throw new common_1.BadRequestException('Code expiré ou invalide. Reconnectez-vous pour en recevoir un nouveau.');
        }
        if (record.attempts >= 5) {
            await this.db
                .delete(auth_schema_1.emailVerificationCodes)
                .where((0, drizzle_orm_1.eq)(auth_schema_1.emailVerificationCodes.id, record.id));
            throw new common_1.BadRequestException('Trop de tentatives. Reconnectez-vous pour recevoir un nouveau code.');
        }
        await this.db
            .update(auth_schema_1.emailVerificationCodes)
            .set({ attempts: record.attempts + 1 })
            .where((0, drizzle_orm_1.eq)(auth_schema_1.emailVerificationCodes.id, record.id));
        const isValid = await bcrypt.compare(dto.otpCode, record.codeHash);
        if (!isValid) {
            const remaining = 5 - (record.attempts + 1);
            throw new common_1.BadRequestException(`Code incorrect. ${remaining} tentative${remaining > 1 ? 's' : ''} restante${remaining > 1 ? 's' : ''}.`);
        }
        await this.db
            .update(auth_schema_1.emailVerificationCodes)
            .set({ usedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(auth_schema_1.emailVerificationCodes.id, record.id));
        return { message: 'Code vérifié avec succès.', otpVerified: true };
    }
    async changePassword(userId, dto) {
        const [user] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, userId))
            .limit(1);
        if (!user)
            throw new common_1.UnauthorizedException('Utilisateur introuvable');
        const isValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
        if (!isValid) {
            throw new common_1.BadRequestException('Mot de passe actuel incorrect');
        }
        const isSame = await bcrypt.compare(dto.newPassword, user.passwordHash);
        if (isSame) {
            throw new common_1.BadRequestException("Le nouveau mot de passe doit être différent de l'actuel");
        }
        if (user.isFirstLogin) {
            const [usedCode] = await this.db
                .select()
                .from(auth_schema_1.emailVerificationCodes)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(auth_schema_1.emailVerificationCodes.userId, userId), (0, drizzle_orm_1.lt)(auth_schema_1.emailVerificationCodes.usedAt, new Date())))
                .limit(1);
            if (!usedCode) {
                throw new common_1.BadRequestException('Vous devez vérifier votre code OTP avant de changer le mot de passe.');
            }
        }
        const passwordHash = await bcrypt.hash(dto.newPassword, 12);
        await this.db
            .update(auth_schema_1.users)
            .set({ passwordHash, isFirstLogin: false, updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, userId));
        await this.db
            .delete(auth_schema_1.emailVerificationCodes)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.emailVerificationCodes.userId, userId));
        await this.db.delete(auth_schema_1.refreshTokens).where((0, drizzle_orm_1.eq)(auth_schema_1.refreshTokens.userId, userId));
        return { message: 'Mot de passe mis à jour. Veuillez vous reconnecter.' };
    }
    async resendOtpCode(userId) {
        const [user] = await this.db
            .select({
            id: auth_schema_1.users.id,
            email: auth_schema_1.users.email,
            firstName: auth_schema_1.users.firstName,
            isFirstLogin: auth_schema_1.users.isFirstLogin,
        })
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, userId))
            .limit(1);
        if (!user || !user.isFirstLogin) {
            throw new common_1.BadRequestException('Action non autorisée.');
        }
        return this.sendOtpCode(user.id, user.email, user.firstName);
    }
    async refreshTokens(userId, incomingToken) {
        const allTokens = await this.db
            .select()
            .from(auth_schema_1.refreshTokens)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(auth_schema_1.refreshTokens.userId, userId), (0, drizzle_orm_1.gt)(auth_schema_1.refreshTokens.expiresAt, new Date())));
        let matchedToken;
        for (const t of allTokens) {
            const match = await bcrypt.compare(incomingToken, t.token);
            if (match) {
                matchedToken = t;
                break;
            }
        }
        if (!matchedToken) {
            throw new common_1.UnauthorizedException('Refresh token invalide ou expiré');
        }
        const [user] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, userId))
            .limit(1);
        if (!user || !user.isActive) {
            throw new common_1.UnauthorizedException('Utilisateur introuvable ou désactivé');
        }
        await this.db
            .delete(auth_schema_1.refreshTokens)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.refreshTokens.id, matchedToken.id));
        return this.generateTokens(user.id, user.email, user.role);
    }
    async logout(userId, incomingToken) {
        const allTokens = await this.db
            .select()
            .from(auth_schema_1.refreshTokens)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.refreshTokens.userId, userId));
        for (const t of allTokens) {
            const match = await bcrypt.compare(incomingToken, t.token);
            if (match) {
                await this.db.delete(auth_schema_1.refreshTokens).where((0, drizzle_orm_1.eq)(auth_schema_1.refreshTokens.id, t.id));
                break;
            }
        }
        return { message: 'Déconnexion réussie' };
    }
    async forgotPassword(dto) {
        const [user] = await this.db
            .select()
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.email, dto.email))
            .limit(1);
        const genericResponse = {
            message: 'Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.',
        };
        if (!user)
            return genericResponse;
        const token = (0, uuid_1.v4)();
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
        await this.db
            .insert(auth_schema_1.passwordResets)
            .values({ userId: user.id, token, expiresAt });
        await this.mailer.sendMail({
            to: user.email,
            subject: 'SUSTPA — Réinitialisation de mot de passe',
            html: `
        <p>Bonjour ${user.firstName},</p>
        <p>Cliquez sur ce lien pour réinitialiser votre mot de passe (valable 1h) :</p>
        <a href="${this.config.get('FRONTEND_URL')}/reset-password?token=${token}">
          Réinitialiser mon mot de passe
        </a>
      `,
        });
        return genericResponse;
    }
    async resetPassword(dto) {
        const [record] = await this.db
            .select()
            .from(auth_schema_1.passwordResets)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(auth_schema_1.passwordResets.token, dto.token), (0, drizzle_orm_1.gt)(auth_schema_1.passwordResets.expiresAt, new Date())))
            .limit(1);
        if (!record || record.usedAt) {
            throw new common_1.BadRequestException('Lien de réinitialisation invalide ou expiré');
        }
        const passwordHash = await bcrypt.hash(dto.password, 12);
        await this.db
            .update(auth_schema_1.users)
            .set({ passwordHash, updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, record.userId));
        await this.db
            .update(auth_schema_1.passwordResets)
            .set({ usedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(auth_schema_1.passwordResets.id, record.id));
        await this.db
            .delete(auth_schema_1.refreshTokens)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.refreshTokens.userId, record.userId));
        return { message: 'Mot de passe réinitialisé avec succès.' };
    }
    async generateTokens(userId, email, role) {
        const payload = {
            sub: userId,
            email,
            role: role,
        };
        const [accessToken, refreshToken] = await Promise.all([
            this.jwt.signAsync(payload, {
                secret: this.config.getOrThrow('JWT_SECRET'),
                expiresIn: '15m',
            }),
            this.jwt.signAsync(payload, {
                secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
                expiresIn: '7d',
            }),
        ]);
        const tokenHash = await bcrypt.hash(refreshToken, 10);
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await this.db
            .insert(auth_schema_1.refreshTokens)
            .values({ userId, token: tokenHash, expiresAt });
        return { accessToken, refreshToken };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase,
        jwt_1.JwtService,
        config_1.ConfigService,
        mailer_1.MailerService])
], AuthService);
//# sourceMappingURL=auth.service.js.map