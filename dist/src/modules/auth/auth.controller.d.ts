import express from 'express';
type Response = express.Response;
import { AuthService } from './auth.service';
import type { JwtPayload } from './strategies/jwt.strategy';
import type { JwtRefreshPayload } from './strategies/jwt-refresh.strategy';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    login(body: unknown, res: Response): Promise<{
        requiresPasswordChange: boolean;
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: import("./decorators/roles.decorator").AppRole;
        };
    }>;
    verifyOtp(user: JwtPayload, body: unknown): Promise<{
        message: string;
        otpVerified: true;
    }>;
    resendOtp(user: JwtPayload): Promise<{
        message: string;
    }>;
    requestOtpChange(user: JwtPayload): Promise<{
        message: string;
    }>;
    changePassword(user: JwtPayload, body: unknown): Promise<{
        message: string;
    }>;
    refresh(user: JwtRefreshPayload, res: Response): Promise<{
        message: string;
    }>;
    logout(user: JwtRefreshPayload, res: Response): Promise<{
        message: string;
    }>;
    forgotPassword(body: unknown): Promise<{
        message: string;
    }>;
    resetPassword(body: unknown): Promise<{
        message: string;
    }>;
}
export {};
