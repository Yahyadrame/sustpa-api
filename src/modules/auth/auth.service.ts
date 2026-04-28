import {
  BadRequestException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { eq, and, gt, lt } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { MailerService } from '@nestjs-modules/mailer';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import {
  users,
  refreshTokens,
  passwordResets,
  emailVerificationCodes,
} from '../../database/schemas/auth.schema';

import type { LoginDto } from './dto/login.dto';
import type {
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/reset-password.dto';
import type {
  ChangePasswordDto,
  VerifyOtpDto,
} from './dto/change-password.dto';
import type { JwtPayload } from './strategies/jwt.strategy';
import type { AppRole } from './decorators/roles.decorator';
import type { TokenPair, AuthResponse } from './auth.types';

function generateOtpCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mailer: MailerService,
  ) {}

  // ─── Login ────────────────────────────────────────────────
  async login(dto: LoginDto): Promise<AuthResponse> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, dto.email))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Ce compte est désactivé');
    }

    const isValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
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
        role: user.role as AppRole,
      },
    };
  }

  // ─── Envoyer OTP ──────────────────────────────────────────
  async sendOtpCode(
    userId: string,
    email: string,
    firstName: string,
  ): Promise<{ message: string }> {
    await this.db
      .delete(emailVerificationCodes)
      .where(eq(emailVerificationCodes.userId, userId));

    const code = generateOtpCode();
    const codeHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.db.insert(emailVerificationCodes).values({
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

  // ─── Vérifier OTP ─────────────────────────────────────────
  async verifyOtpCode(
    userId: string,
    dto: VerifyOtpDto,
  ): Promise<{ message: string; otpVerified: true }> {
    const [record] = await this.db
      .select()
      .from(emailVerificationCodes)
      .where(
        and(
          eq(emailVerificationCodes.userId, userId),
          gt(emailVerificationCodes.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (!record) {
      throw new BadRequestException(
        'Code expiré ou invalide. Reconnectez-vous pour en recevoir un nouveau.',
      );
    }

    if (record.attempts >= 5) {
      await this.db
        .delete(emailVerificationCodes)
        .where(eq(emailVerificationCodes.id, record.id));
      throw new BadRequestException(
        'Trop de tentatives. Reconnectez-vous pour recevoir un nouveau code.',
      );
    }

    await this.db
      .update(emailVerificationCodes)
      .set({ attempts: record.attempts + 1 })
      .where(eq(emailVerificationCodes.id, record.id));

    const isValid = await bcrypt.compare(dto.otpCode, record.codeHash);
    if (!isValid) {
      const remaining = 5 - (record.attempts + 1);
      throw new BadRequestException(
        `Code incorrect. ${remaining} tentative${remaining > 1 ? 's' : ''} restante${remaining > 1 ? 's' : ''}.`,
      );
    }

    await this.db
      .update(emailVerificationCodes)
      .set({ usedAt: new Date() })
      .where(eq(emailVerificationCodes.id, record.id));

    return { message: 'Code vérifié avec succès.', otpVerified: true };
  }

  // ─── Changer mot de passe ─────────────────────────────────
  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) throw new UnauthorizedException('Utilisateur introuvable');

    const isValid = await bcrypt.compare(
      dto.currentPassword,
      user.passwordHash,
    );
    if (!isValid) {
      throw new BadRequestException('Mot de passe actuel incorrect');
    }

    const isSame = await bcrypt.compare(dto.newPassword, user.passwordHash);
    if (isSame) {
      throw new BadRequestException(
        "Le nouveau mot de passe doit être différent de l'actuel",
      );
    }

    if (user.isFirstLogin) {
      const [usedCode] = await this.db
        .select()
        .from(emailVerificationCodes)
        .where(
          and(
            eq(emailVerificationCodes.userId, userId),
            lt(emailVerificationCodes.usedAt, new Date()),
          ),
        )
        .limit(1);

      if (!usedCode) {
        throw new BadRequestException(
          'Vous devez vérifier votre code OTP avant de changer le mot de passe.',
        );
      }
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);

    await this.db
      .update(users)
      .set({ passwordHash, isFirstLogin: false, updatedAt: new Date() })
      .where(eq(users.id, userId));

    await this.db
      .delete(emailVerificationCodes)
      .where(eq(emailVerificationCodes.userId, userId));
    await this.db.delete(refreshTokens).where(eq(refreshTokens.userId, userId));

    return { message: 'Mot de passe mis à jour. Veuillez vous reconnecter.' };
  }

  // ─── Renvoyer OTP ─────────────────────────────────────────
  async resendOtpCode(userId: string): Promise<{ message: string }> {
    const [user] = await this.db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        isFirstLogin: users.isFirstLogin,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user || !user.isFirstLogin) {
      throw new BadRequestException('Action non autorisée.');
    }

    return this.sendOtpCode(user.id, user.email, user.firstName);
  }

  // ─── Refresh tokens ───────────────────────────────────────
  async refreshTokens(
    userId: string,
    incomingToken: string,
  ): Promise<TokenPair> {
    // ✅ Le token stocké en DB est un hash bcrypt — on compare avec bcrypt
    const allTokens = await this.db
      .select()
      .from(refreshTokens)
      .where(
        and(
          eq(refreshTokens.userId, userId),
          gt(refreshTokens.expiresAt, new Date()),
        ),
      );

    // Trouver le token correspondant parmi les tokens valides
    let matchedToken: (typeof allTokens)[number] | undefined;
    for (const t of allTokens) {
      const match = await bcrypt.compare(incomingToken, t.token);
      if (match) {
        matchedToken = t;
        break;
      }
    }

    if (!matchedToken) {
      throw new UnauthorizedException('Refresh token invalide ou expiré');
    }

    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Utilisateur introuvable ou désactivé');
    }

    await this.db
      .delete(refreshTokens)
      .where(eq(refreshTokens.id, matchedToken.id));

    return this.generateTokens(user.id, user.email, user.role);
  }

  // ─── Logout ───────────────────────────────────────────────
  async logout(
    userId: string,
    incomingToken: string,
  ): Promise<{ message: string }> {
    // Trouver et supprimer le bon token parmi ceux de l'utilisateur
    const allTokens = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.userId, userId));

    for (const t of allTokens) {
      const match = await bcrypt.compare(incomingToken, t.token);
      if (match) {
        await this.db.delete(refreshTokens).where(eq(refreshTokens.id, t.id));
        break;
      }
    }

    return { message: 'Déconnexion réussie' };
  }

  // ─── Forgot password ──────────────────────────────────────
  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, dto.email))
      .limit(1);

    const genericResponse = {
      message:
        'Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.',
    };

    if (!user) return genericResponse;

    const token = uuidv4();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await this.db
      .insert(passwordResets)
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

  // ─── Reset password ───────────────────────────────────────
  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const [record] = await this.db
      .select()
      .from(passwordResets)
      .where(
        and(
          eq(passwordResets.token, dto.token),
          gt(passwordResets.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (!record || record.usedAt) {
      throw new BadRequestException(
        'Lien de réinitialisation invalide ou expiré',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    await this.db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, record.userId));

    await this.db
      .update(passwordResets)
      .set({ usedAt: new Date() })
      .where(eq(passwordResets.id, record.id));

    await this.db
      .delete(refreshTokens)
      .where(eq(refreshTokens.userId, record.userId));

    return { message: 'Mot de passe réinitialisé avec succès.' };
  }

  // ─── Helper privé ─────────────────────────────────────────
  private async generateTokens(
    userId: string,
    email: string,
    role: string,
  ): Promise<TokenPair> {
    const payload: Omit<JwtPayload, 'iat' | 'exp'> = {
      sub: userId,
      email,
      role: role as AppRole,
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

    // ✅ Stocke le HASH du refresh token (pas le token brut)
    const tokenHash = await bcrypt.hash(refreshToken, 10);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.db
      .insert(refreshTokens)
      .values({ userId, token: tokenHash, expiresAt });

    return { accessToken, refreshToken };
  }
}
