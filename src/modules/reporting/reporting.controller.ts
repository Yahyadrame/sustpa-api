import { Controller, Get, Query } from '@nestjs/common';
import { ReportingService } from './reporting.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import { ReportFiltersSchema } from './dto/report-filters.dto';

@Controller('reporting')
export class ReportingController {
  constructor(private readonly reportingService: ReportingService) {}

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
