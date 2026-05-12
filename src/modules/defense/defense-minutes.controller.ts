import {
  Controller,
  Get,
  Post,
  Param,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { DefenseMinutesService } from './defense-minutes.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

@Controller('defense')
export class DefenseMinutesController {
  constructor(private readonly defenseMinutesService: DefenseMinutesService) {}

  // ─── Générer le PV PDF pour une soutenance ────────────────────────────────
  // POST /defense/:id/minutes
  // Réservé au RESPONSIBLE et ADMIN
  // Génère un document PDF récapitulant les informations de la soutenance et le résultat final.
  @Post(':id/minutes')
  @Roles('RESPONSIBLE', 'ADMIN', 'TEACHER')
  @HttpCode(HttpStatus.OK)
  generateMinutes(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.defenseMinutesService.generateMinutes(user, id);
  }

  // ─── Télécharger / streamer le PV PDF ─────────────────────────────────────
  // GET /defense/:id/minutes/stream
  // Accessible à RESPONSIBLE, ADMIN, TEACHER, JURY_MEMBER
  // Pattern identique au streaming des livrables — jamais d'URL Cloudinary directe
  @Get(':id/minutes/stream')
  @Roles('RESPONSIBLE', 'ADMIN', 'TEACHER', 'JURY_MEMBER')
  async streamMinutes(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const file = await this.defenseMinutesService.streamMinutes(user, id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="pv_soutenance_${id}.pdf"`,
    });
    return file;
  }
}
