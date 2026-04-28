import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
// ✅ CORRIGÉ — import type pour Request
import type { Request } from 'express';
import type { JwtPayload } from './jwt.strategy';

export interface JwtRefreshPayload extends JwtPayload {
  refreshToken: string;
}

// ✅ CORRIGÉ — typage strict de req.cookies
interface RequestWithCookies extends Request {
  cookies: Record<string, string | undefined>;
}

function refreshCookieExtractor(req: RequestWithCookies): string | null {
  return req?.cookies?.['refresh_token'] ?? null;
}

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: refreshCookieExtractor,
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      passReqToCallback: true,
    });
  }

  validate(req: RequestWithCookies, payload: JwtPayload): JwtRefreshPayload {
    // ✅ CORRIGÉ — accès typé strict, plus de `any`
    const refreshToken = req?.cookies?.['refresh_token'];
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token manquant');
    }
    return { ...payload, refreshToken };
  }
}
