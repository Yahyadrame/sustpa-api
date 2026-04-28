import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { z } from 'zod';

import { UsersService } from './users.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

import { CreateUserSchema, type CreateUserDto } from './dto/create-user.dto';
import { UpdateUserSchema, type UpdateUserDto } from './dto/update-user.dto';

// ✅ CORRIGÉ — ChangeRoleSchema accepte responsibleLevel
const ChangeRoleSchema = z
  .object({
    role: z.enum(['STUDENT', 'TEACHER', 'RESPONSIBLE', 'JURY_MEMBER', 'ADMIN']),
    responsibleLevel: z.enum(['LICENCE', 'MASTER', 'DOCTORAL']).optional(),
  })
  .refine((d) => d.role !== 'RESPONSIBLE' || !!d.responsibleLevel, {
    message: 'Un responsable doit avoir un niveau supervisé',
    path: ['responsibleLevel'],
  });

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ─── Créer un compte (ADMIN) ──────────────────────────────────────────────
  @Post()
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  createUser(@CurrentUser() user: JwtPayload, @Body() body: unknown) {
    const dto: CreateUserDto = CreateUserSchema.parse(body);
    return this.usersService.createUser(user, dto);
  }

  // ─── Lister tous les utilisateurs ────────────────────────────────────────
  @Get()
  @Roles('ADMIN', 'RESPONSIBLE')
  findAllUsers(
    @CurrentUser() user: JwtPayload,
    @Query('search') search?: string,
  ) {
    return this.usersService.findAllUsers(user, search);
  }

  // ─── Lister les enseignants (pour affectation projets) ───────────────────
  @Get('teachers')
  @Roles('ADMIN', 'RESPONSIBLE', 'STUDENT')
  findTeachers(@CurrentUser() user: JwtPayload) {
    return this.usersService.findTeachers(user);
  }

  // ─── Profil de l'utilisateur connecté ────────────────────────────────────
  @Get('me')
  getMe(@CurrentUser() user: JwtPayload) {
    return this.usersService.findUserById(user, user.sub);
  }

  // ─── Détail d'un utilisateur ──────────────────────────────────────────────
  @Get(':id')
  @Roles('ADMIN', 'RESPONSIBLE')
  findUser(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.usersService.findUserById(user, id);
  }

  // ─── Mettre à jour un utilisateur ────────────────────────────────────────
  @Patch(':id')
  updateUser(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const dto: UpdateUserDto = UpdateUserSchema.parse(body);
    return this.usersService.updateUser(user, id, dto);
  }

  // ─── Changer le rôle (ADMIN) ──────────────────────────────────────────────
  // ✅ CORRIGÉ — transmet responsibleLevel au service
  @Patch(':id/role')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  changeRole(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const { role, responsibleLevel } = ChangeRoleSchema.parse(body);
    return this.usersService.changeUserRole(user, id, role, responsibleLevel);
  }

  // ─── Forcer réinitialisation mot de passe (ADMIN) ────────────────────────
  @Post(':id/reset-password')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  forcePasswordReset(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.usersService.forcePasswordReset(user, id);
  }
}
