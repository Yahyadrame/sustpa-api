import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/*
  ✅ CORRIGÉ — isolatedModules + emitDecoratorMetadata :
  Response doit être importé à la fois :
  - comme valeur (import { Response }) pour le metadata des décorateurs
  - ET comme type (import type { Response }) pour le typage TS pur

  La solution : utiliser uniquement l'import de valeur sans `type`,
  ce qui satisfait les deux contraintes simultanément.
  L'import namespace `* as express` est nécessaire car avec
  module:nodenext, express n'exporte pas Response comme named export
  de valeur directement utilisable dans les décorateurs.
*/
import express from 'express';
type Response = express.Response;

import { AuthService } from './auth.service';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';

import { LoginSchema, type LoginDto } from './dto/login.dto';
import {
  VerifyOtpSchema,
  type VerifyOtpDto,
  ChangePasswordSchema,
  type ChangePasswordDto,
} from './dto/change-password.dto';
import {
  ForgotPasswordSchema,
  type ForgotPasswordDto,
  ResetPasswordSchema,
  type ResetPasswordDto,
} from './dto/reset-password.dto';
import type { JwtPayload } from './strategies/jwt.strategy';
import type { JwtRefreshPayload } from './strategies/jwt-refresh.strategy';

// ─── Helpers cookies ──────────────────────────────────────────
function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
): void {
  const isProd = process.env.NODE_ENV === 'production';

  res.cookie('access_token', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 15 * 60 * 1000,
    path: '/',
  });

  res.cookie('refresh_token', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearAuthCookies(res: Response): void {
  res.clearCookie('access_token', { path: '/' });
  res.clearCookie('refresh_token', { path: '/' });
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const dto: LoginDto = LoginSchema.parse(body);
    const result = await this.authService.login(dto);

    setAuthCookies(res, result.accessToken, result.refreshToken);

    return {
      requiresPasswordChange: result.requiresPasswordChange,
      user: result.user,
    };
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  verifyOtp(@CurrentUser() user: JwtPayload, @Body() body: unknown) {
    const dto: VerifyOtpDto = VerifyOtpSchema.parse(body);
    return this.authService.verifyOtpCode(user.sub, dto);
  }

  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  resendOtp(@CurrentUser() user: JwtPayload) {
    return this.authService.resendOtpCode(user.sub);
  }

  @Post('request-otp-change')
  @HttpCode(HttpStatus.OK)
  async requestOtpChange(@CurrentUser() user: JwtPayload) {
    // Récupérer l'email de l'utilisateur
    const userEntity = await this.authService.getUserProfile(user.sub);
    return this.authService.sendOtpCode(user.sub, userEntity.email, userEntity.firstName);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  changePassword(@CurrentUser() user: JwtPayload, @Body() body: unknown) {
    const dto: ChangePasswordDto = ChangePasswordSchema.parse(body);
    return this.authService.changePassword(user.sub, dto);
  }

  @Public()
  @UseGuards(AuthGuard('jwt-refresh'))
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @CurrentUser() user: JwtRefreshPayload,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.authService.refreshTokens(
      user.sub,
      user.refreshToken,
    );
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    return { message: 'Tokens renouvelés' };
  }

  @UseGuards(AuthGuard('jwt-refresh'))
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser() user: JwtRefreshPayload,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(user.sub, user.refreshToken);
    clearAuthCookies(res);
    return { message: 'Déconnexion réussie' };
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() body: unknown) {
    const dto: ForgotPasswordDto = ForgotPasswordSchema.parse(body);
    return this.authService.forgotPassword(dto);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() body: unknown) {
    const dto: ResetPasswordDto = ResetPasswordSchema.parse(body);
    return this.authService.resetPassword(dto);
  }
}
