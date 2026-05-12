import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { MailNotificationService } from '../../mail/mail-notification.service';
import * as schema from '../../database/schemas/index';
import type { LoginDto } from './dto/login.dto';
import type { ForgotPasswordDto, ResetPasswordDto } from './dto/reset-password.dto';
import type { ChangePasswordDto, VerifyOtpDto } from './dto/change-password.dto';
import type { TokenPair, AuthResponse } from './auth.types';
export declare class AuthService {
    private readonly db;
    private readonly jwt;
    private readonly config;
    private readonly mailer;
    constructor(db: NodePgDatabase<typeof schema>, jwt: JwtService, config: ConfigService, mailer: MailNotificationService);
    getUserProfile(userId: string): Promise<{
        email: string;
        firstName: string;
    }>;
    login(dto: LoginDto): Promise<AuthResponse>;
    sendOtpCode(userId: string, email: string, firstName: string): Promise<{
        message: string;
    }>;
    verifyOtpCode(userId: string, dto: VerifyOtpDto): Promise<{
        message: string;
        otpVerified: true;
    }>;
    changePassword(userId: string, dto: ChangePasswordDto): Promise<{
        message: string;
    }>;
    resendOtpCode(userId: string): Promise<{
        message: string;
    }>;
    refreshTokens(userId: string, incomingToken: string): Promise<TokenPair>;
    logout(userId: string, incomingToken: string): Promise<{
        message: string;
    }>;
    forgotPassword(dto: ForgotPasswordDto): Promise<{
        message: string;
    }>;
    resetPassword(dto: ResetPasswordDto): Promise<{
        message: string;
    }>;
    private generateTokens;
}
