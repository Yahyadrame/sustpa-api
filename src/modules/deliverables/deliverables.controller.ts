import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { Response as ExpressResponse } from 'express';

import { DeliverablesService } from './deliverables.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

import {
  UploadDeliverableSchema,
  type UploadDeliverableDto,
} from './dto/upload-deliverable.dto';
import {
  ReviewDeliverableSchema,
  type ReviewDeliverableDto,
} from './dto/review-deliverable.dto';
import { AddCommentSchema, type AddCommentDto } from './dto/add-comment.dto';

@Controller('deliverables')
export class DeliverablesController {
  constructor(private readonly deliverablesService: DeliverablesService) {}

  @Post()
  @Roles('STUDENT')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  uploadDeliverable(
    @CurrentUser() user: JwtPayload,
    @Body() body: unknown,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new Error('Aucun fichier fourni');
    const dto: UploadDeliverableDto = UploadDeliverableSchema.parse(body);
    return this.deliverablesService.uploadDeliverable(user, dto, file);
  }

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.deliverablesService.findAllDeliverables(user);
  }

  // ✅ Déclaré AVANT :id pour éviter le conflit de route NestJS
  @Get(':id/stream')
  async streamFile(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Res() res: ExpressResponse,
  ) {
    try {
      await this.deliverablesService.streamFile(user, id, res);
    } catch (err: unknown) {
      if (!res.headersSent) {
        const status =
          err instanceof NotFoundException
            ? HttpStatus.NOT_FOUND
            : err instanceof Error && err.message.includes('refusé')
              ? HttpStatus.FORBIDDEN
              : HttpStatus.INTERNAL_SERVER_ERROR;

        const message =
          err instanceof Error ? err.message : 'Erreur interne du serveur';

        res.status(status).json({ message, statusCode: status });
      }
    }
  }

  @Get(':id')
  findOne(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.deliverablesService.findDeliverableById(user, id);
  }

  @Get('project/:projectId/milestone/:milestoneId/versions')
  findVersions(
    @CurrentUser() user: JwtPayload,
    @Param('projectId') projectId: string,
    @Param('milestoneId') milestoneId: string,
  ) {
    return this.deliverablesService.findVersionsByMilestone(
      user,
      projectId,
      milestoneId,
    );
  }

  // CORRECTION : @Roles('TEACHER', 'RESPONSIBLE') — le guard bloquait
  // le RESPONSIBLE-encadrant avant même d'atteindre la vérification supervisorId du service
  @Patch(':id/review')
  @Roles('TEACHER', 'RESPONSIBLE')
  reviewDeliverable(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const dto: ReviewDeliverableDto = ReviewDeliverableSchema.parse(body);
    return this.deliverablesService.reviewDeliverable(user, id, dto);
  }

  // ✅ TEACHER + JURY_MEMBER peuvent annoter (commentaire libre)
  @Post(':id/comments')
  @Roles('TEACHER', 'JURY_MEMBER', 'RESPONSIBLE')
  @HttpCode(HttpStatus.CREATED)
  addComment(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const dto: AddCommentDto = AddCommentSchema.parse(body);
    return this.deliverablesService.addComment(user, id, dto);
  }

  @Get(':id/audit')
  @Roles('TEACHER', 'RESPONSIBLE', 'ADMIN')
  getAuditLog(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.deliverablesService.getAuditLog(user, id);
  }
}
