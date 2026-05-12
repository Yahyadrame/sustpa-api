import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

import {
  CreateProjectSchema,
  type CreateProjectDto,
} from './dto/create-project.dto';
import {
  CreateSubjectSchema,
  type CreateSubjectDto,
} from './dto/create-subject.dto';
import {
  ApplySubjectSchema,
  type ApplySubjectDto,
} from './dto/apply-subject.dto';
import {
  CreateMilestoneSchema,
  type CreateMilestoneDto,
} from './dto/create-milestone.dto';
import {
  AssignSupervisorSchema,
  type AssignSupervisorDto,
} from './dto/assign-supervisor.dto';
import {
  ReviewApplicationSchema,
  type ReviewApplicationDto,
} from './dto/review-application.dto';
import { z } from 'zod';
import type { ValidateSubjectPayload } from './projects.service';

const ValidateSubjectSchema = z
  .object({
    action: z.enum(['APPROVE', 'REJECT']),
    reason: z.string().min(10).optional(),
    supervisorId: z.string().uuid().optional(),
  })
  .refine((d) => d.action !== 'REJECT' || !!d.reason, {
    message: 'Un motif est obligatoire en cas de refus',
    path: ['reason'],
  });

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  // ═══════════════════════════════════════════════════════════════════════════
  // ① ROUTES STATIQUES — déclarées AVANT les routes paramétrées (:id)
  //    pour éviter les conflits de résolution NestJS
  // ═══════════════════════════════════════════════════════════════════════════

  @Post('subjects')
  @Roles('TEACHER', 'RESPONSIBLE', 'STUDENT')
  @HttpCode(HttpStatus.CREATED)
  createSubject(@CurrentUser() user: JwtPayload, @Body() body: unknown) {
    const dto: CreateSubjectDto = CreateSubjectSchema.parse(body);
    return this.projectsService.createSubject(user, dto);
  }

  @Get('subjects/all')
  findAllSubjects(@CurrentUser() user: JwtPayload) {
    return this.projectsService.findAllSubjects(user);
  }

  @Get('subjects/pending')
  @Roles('RESPONSIBLE')
  findPendingSubjects(@CurrentUser() user: JwtPayload) {
    return this.projectsService.findPendingSubjects(user);
  }

  // ✅ Route statique "mine" AVANT la route paramétrée ":id"
  @Get('applications/mine')
  @Roles('STUDENT')
  getMyApplications(@CurrentUser() user: JwtPayload) {
    return this.projectsService.getMyApplications(user);
  }

  @Post('applications/apply')
  @Roles('STUDENT')
  @HttpCode(HttpStatus.CREATED)
  applyToSubject(@CurrentUser() user: JwtPayload, @Body() body: unknown) {
    const dto: ApplySubjectDto = ApplySubjectSchema.parse(body);
    return this.projectsService.applyToSubject(user, dto);
  }

  @Patch('applications/:id/review')
  @Roles('TEACHER', 'RESPONSIBLE')
  reviewApplication(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    const dto: ReviewApplicationDto = ReviewApplicationSchema.parse(body);
    return this.projectsService.reviewApplication(user, id, dto);
  }

  @Get('subjects/:id')
  findSubject(@Param('id', ParseUUIDPipe) id: string) {
    return this.projectsService.findSubjectById(id);
  }

  @Delete('subjects/:id')
  @Roles('TEACHER', 'RESPONSIBLE', 'STUDENT')
  deleteSubject(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projectsService.deleteSubject(user, id);
  }

  @Patch('subjects/:id/validate')
  @Roles('RESPONSIBLE')
  validateSubject(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    const payload = ValidateSubjectSchema.parse(body);
    return this.projectsService.validateSubject(user, id, payload);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ② ROUTES PARAMÉTRÉES (:id)
  // ═══════════════════════════════════════════════════════════════════════════

  @Post()
  @Roles('STUDENT')
  @HttpCode(HttpStatus.CREATED)
  createProject(@CurrentUser() user: JwtPayload, @Body() body: unknown) {
    const dto: CreateProjectDto = CreateProjectSchema.parse(body);
    return this.projectsService.createProject(user, dto);
  }

  @Get()
  findAllProjects(@CurrentUser() user: JwtPayload) {
    return this.projectsService.findAllProjects(user);
  }

  @Get(':id')
  findProject(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projectsService.findProjectById(user, id);
  }

  @Patch(':id/approve')
  @Roles('RESPONSIBLE', 'ADMIN')
  approveProject(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projectsService.reviewProject(user, id, 'APPROVE');
  }

  @Patch(':id/reject')
  @Roles('RESPONSIBLE', 'ADMIN')
  rejectProject(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { reason: string },
  ) {
    return this.projectsService.reviewProject(user, id, 'REJECT', body.reason);
  }

  @Patch(':id/assign-supervisor')
  @Roles('RESPONSIBLE', 'ADMIN')
  assignSupervisor(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    const dto: AssignSupervisorDto = AssignSupervisorSchema.parse(body);
    return this.projectsService.assignSupervisor(user, id, dto);
  }

  @Patch(':id/archive')
  @Roles('RESPONSIBLE', 'ADMIN')
  archiveProject(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projectsService.archiveProject(user, id);
  }

  @Post(':id/milestones')
  @Roles('TEACHER', 'RESPONSIBLE')
  @HttpCode(HttpStatus.CREATED)
  createMilestone(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    const dto: CreateMilestoneDto = CreateMilestoneSchema.parse(body);
    return this.projectsService.createMilestone(user, id, dto);
  }

  @Get(':id/milestones')
  findMilestones(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projectsService.findMilestonesByProject(user, id);
  }

  // CORRECTION : @Roles('TEACHER', 'RESPONSIBLE') — le RESPONSIBLE-encadrant
  // doit pouvoir marquer le jalon final (le service vérifie ensuite project.supervisorId)
  @Patch(':id/milestones/:milestoneId/set-final')
  @Roles('TEACHER', 'RESPONSIBLE')
  setMilestoneFinal(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) projectId: string,
    @Param('milestoneId', ParseUUIDPipe) milestoneId: string,
  ) {
    return this.projectsService.setMilestoneFinal(user, projectId, milestoneId);
  }
}
