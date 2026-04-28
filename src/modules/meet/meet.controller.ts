import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { MeetService } from './meet.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

import {
  CreateSessionSchema,
  type CreateSessionDto,
} from './dto/create-session.dto';
import {
  UpdateSessionSchema,
  type UpdateSessionDto,
} from './dto/update-session.dto';

@Controller('meet')
export class MeetController {
  constructor(private readonly meetService: MeetService) {}

  @Post()
  @Roles('TEACHER', 'RESPONSIBLE')
  @HttpCode(HttpStatus.CREATED)
  createSession(@CurrentUser() user: JwtPayload, @Body() body: unknown) {
    const dto: CreateSessionDto = CreateSessionSchema.parse(body);
    return this.meetService.createSession(user, dto);
  }

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.meetService.findAllSessions(user);
  }

  // CORRECTION : ParseUUIDPipe sur tous les @Param('id')
  // Sans ce pipe, un id non-UUID (ex: "undefined") atteint Drizzle
  // et crashe PostgreSQL avec "invalid input syntax for type uuid"
  @Get(':id')
  findOne(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.meetService.findSessionById(user, id);
  }

  @Patch(':id')
  @Roles('TEACHER', 'RESPONSIBLE')
  updateSession(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    const dto: UpdateSessionDto = UpdateSessionSchema.parse(body);
    return this.meetService.updateSession(user, id, dto);
  }

  @Patch(':id/confirm')
  @Roles('STUDENT')
  @HttpCode(HttpStatus.OK)
  confirmSession(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.meetService.confirmSession(user, id);
  }

  @Patch(':id/report')
  @Roles('TEACHER', 'RESPONSIBLE')
  @HttpCode(HttpStatus.OK)
  submitReport(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { report: string },
  ) {
    return this.meetService.submitReport(user, id, body.report);
  }

  @Delete(':id')
  @Roles('TEACHER', 'RESPONSIBLE', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  deleteSession(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.meetService.deleteSession(user, id);
  }
}
