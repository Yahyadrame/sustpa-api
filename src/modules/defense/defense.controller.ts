import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { DefenseService } from './defense.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

import {
  CreateDefenseSchema,
  type CreateDefenseDto,
} from './dto/create-defense.dto';
import {
  GradeDefenseSchema,
  type GradeDefenseDto,
} from './dto/grade-defense.dto';
import { AssignJurySchema, type AssignJuryDto } from './dto/assign-jury.dto';

@Controller('defenses')
export class DefenseController {
  constructor(private readonly defenseService: DefenseService) {}

  @Post()
  @Roles('RESPONSIBLE', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  createDefense(@CurrentUser() user: JwtPayload, @Body() body: unknown) {
    const dto: CreateDefenseDto = CreateDefenseSchema.parse(body);
    return this.defenseService.createDefense(user, dto);
  }

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.defenseService.findAllDefenses(user);
  }

  /*
    CORRECTION : ParseUUIDPipe sur @Param('id') — NestJS rejette
    immédiatement tout id qui n'est pas un UUID valide (y compris la
    chaîne "undefined") avec un 400 Bad Request, avant même d'atteindre
    le service et la requête Drizzle. Cela empêche le crash PostgreSQL
    "invalid input syntax for type uuid: undefined".
  */
  @Get(':id')
  findOne(
    @CurrentUser() user: JwtPayload,

    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.defenseService.findDefenseById(user, id);
  }

  @Patch(':id/assign-jury')
  @Roles('RESPONSIBLE', 'ADMIN')
  assignJury(
    @CurrentUser() user: JwtPayload,

    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    const dto: AssignJuryDto = AssignJurySchema.parse(body);
    return this.defenseService.assignJury(user, id, dto);
  }

  @Patch(':id/grade')
  @Roles('JURY_MEMBER', 'RESPONSIBLE', 'ADMIN')
  gradeDefense(
    @CurrentUser() user: JwtPayload,

    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    const dto: GradeDefenseDto = GradeDefenseSchema.parse(body);
    return this.defenseService.gradeDefense(user, id, dto);
  }
}
