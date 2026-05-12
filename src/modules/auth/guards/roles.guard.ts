import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, AppRole } from '../decorators/roles.decorator';
import { JwtPayload } from '../strategies/jwt.strategy';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<AppRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Pas de restriction de rôle → accès libre (après JWT)
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest<{ user: JwtPayload }>();
    const { user } = request;

    if (!user || !requiredRoles.includes(user.role)) {
      console.warn(
        `[RolesGuard] Forbidden: User role '${user?.role}' does not match required roles: [${requiredRoles.join(', ')}]`,
      );
      throw new ForbiddenException(
        `Accès refusé — rôle requis : ${requiredRoles.join(' | ')}`,
      );
    }
    return true;
  }
}
