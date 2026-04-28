import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
// ✅ CORRIGÉ — import type pour Request (isolatedModules + emitDecoratorMetadata)
import type { Request } from 'express';
import type { AppRole } from '../decorators/roles.decorator';

export interface JwtPayload {
  sub: string;
  email: string;
  role: AppRole;
  iat?: number;
  exp?: number;
}

// ✅ CORRIGÉ — typage strict de req.cookies via interface dédiée
interface RequestWithCookies extends Request {
  cookies: Record<string, string | undefined>;
}

function cookieExtractor(req: RequestWithCookies): string | null {
  return req?.cookies?.['access_token'] ?? null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: cookieExtractor,
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      passReqToCallback: false,
    });
  }

  validate(payload: JwtPayload): JwtPayload {
    if (!payload.sub || !payload.email || !payload.role) {
      throw new UnauthorizedException('Token invalide');
    }
    return payload;
  }
}
