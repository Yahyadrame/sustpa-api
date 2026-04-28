import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Patch,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { z } from 'zod';
import { AdminService } from './admin.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import { BulkActionSchema, type BulkActionDto } from './dto/bulk-action.dto';

// CORRECTION BUG 10 : ChangeRoleSchema accepte responsibleLevel
// obligatoire quand role === 'RESPONSIBLE'
const ChangeRoleSchema = z
  .object({
    role: z.enum(['STUDENT', 'TEACHER', 'RESPONSIBLE', 'JURY_MEMBER', 'ADMIN']),
    responsibleLevel: z.enum(['LICENCE', 'MASTER', 'DOCTORAL']).optional(),
  })
  .refine((d) => d.role !== 'RESPONSIBLE' || !!d.responsibleLevel, {
    message: 'Un responsable doit avoir un niveau supervisé',
    path: ['responsibleLevel'],
  });

@Controller('admin')
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  getStats(@CurrentUser() user: JwtPayload) {
    return this.adminService.getAdminStats(user);
  }

  @Get('audit')
  getAuditLogs(
    @CurrentUser() user: JwtPayload,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('filter') filter?: string,
  ) {
    return this.adminService.getAuditLogs(
      user,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 50,
      filter,
    );
  }

  // CORRECTION BUG 10 : transmettre responsibleLevel au service
  // ParseUUIDPipe ajouté pour éviter le crash PostgreSQL sur UUID invalide
  @Patch('users/:id/role')
  @HttpCode(HttpStatus.OK)
  changeRole(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    const { role, responsibleLevel } = ChangeRoleSchema.parse(body);
    return this.adminService.changeUserRole(user, id, role, responsibleLevel);
  }

  @Post('users/:id/reset-password')
  @HttpCode(HttpStatus.OK)
  forceReset(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminService.forcePasswordReset(user, id);
  }

  @Post('bulk')
  @HttpCode(HttpStatus.OK)
  bulkAction(@CurrentUser() user: JwtPayload, @Body() body: unknown) {
    const dto: BulkActionDto = BulkActionSchema.parse(body);
    return this.adminService.bulkAction(user, dto);
  }
}
