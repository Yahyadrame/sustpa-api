import { Module } from '@nestjs/common';
import { ReportingController } from './reporting.controller';
import { ReportingService } from './reporting.service';
import { PVGeneratorService } from './pv-generator.service';
import { PDFGeneratorService } from './pdf-generator.service';

@Module({
  controllers: [ReportingController],
  providers: [ReportingService, PVGeneratorService, PDFGeneratorService],
  exports: [ReportingService, PVGeneratorService, PDFGeneratorService],
})
export class ReportingModule {}
