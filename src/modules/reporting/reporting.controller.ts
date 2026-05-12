import { Controller, Get, Post, Body, Param, Query, Res, StreamableFile } from '@nestjs/common';
import { ReportingService } from './reporting.service';
import { PVGeneratorService } from './pv-generator.service';
import { PDFGeneratorService } from './pdf-generator.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import { ReportFiltersSchema } from './dto/report-filters.dto';
import type { GeneratePvDto } from './dto/generate-pv.dto';

@Controller('reporting')
export class ReportingController {
  constructor(
    private readonly reportingService: ReportingService,
    private readonly pvGeneratorService: PVGeneratorService,
    private readonly pdfGeneratorService: PDFGeneratorService,
  ) {}

  @Post('pv/:defenseId/generate')
  @Roles('RESPONSIBLE', 'ADMIN', 'TEACHER')
  async generateDynamicPV(
    @Param('defenseId') defenseId: string,
    @Body() dto: GeneratePvDto,
    @Res({ passthrough: true }) res: any,
  ) {
    const baseData = await this.pvGeneratorService.getPVData(defenseId);
    // Fusionner baseData avec les données dynamiques (dto)
    const dynamicData = { ...baseData, manualFields: dto.manualFields, theseSpecific: dto.theseSpecific };
    
    const pdfBuffer = await this.pdfGeneratorService.generateDynamicPV(dynamicData, dto.projectType);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="PV_${dto.projectType}_${defenseId}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });

    return new StreamableFile(pdfBuffer);
  }

  @Get('pv/:defenseId')
  @Roles('RESPONSIBLE', 'ADMIN', 'TEACHER')
  getPVData(@Param('defenseId') defenseId: string) {
    return this.pvGeneratorService.getPVData(defenseId);
  }

  @Get('global')
  @Roles('RESPONSIBLE', 'ADMIN')
  getGlobalStats(@CurrentUser() user: JwtPayload) {
    return this.reportingService.getGlobalStats(user);
  }

  @Get('teacher')
  @Roles('TEACHER', 'RESPONSIBLE')
  getTeacherStats(@CurrentUser() user: JwtPayload) {
    return this.reportingService.getTeacherStats(user);
  }

  @Get('student')
  @Roles('STUDENT')
  getStudentStats(@CurrentUser() user: JwtPayload) {
    return this.reportingService.getStudentStats(user);
  }

  @Get('export')
  @Roles('RESPONSIBLE', 'ADMIN')
  exportProjects(@CurrentUser() user: JwtPayload, @Query() query: unknown) {
    const filters = ReportFiltersSchema.parse(query);
    return this.reportingService.exportProjects(user, filters);
  }
}
