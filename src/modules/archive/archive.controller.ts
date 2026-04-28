import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
} from '@nestjs/common';
import { ArchiveService } from './archive.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import {
  ArchiveProjectSchema,
  type ArchiveProjectDto,
} from './dto/archive-project.dto';

@Controller('archive')
export class ArchiveController {
  constructor(private readonly archiveService: ArchiveService) {}

  // MODIFIÉ : RESPONSIBLE → RESPONSIBLE
  @Get()
  @Roles('RESPONSIBLE', 'ADMIN', 'TEACHER')
  findAll(@CurrentUser() user: JwtPayload) {
    return this.archiveService.findArchivedProjects(user);
  }

  @Patch(':id')
  @Roles('RESPONSIBLE', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  archiveProject(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const dto: ArchiveProjectDto = ArchiveProjectSchema.parse(body);
    return this.archiveService.archiveProject(user, id, dto);
  }
}
