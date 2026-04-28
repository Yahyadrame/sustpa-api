import { Module } from '@nestjs/common';
import { DeliverablesController } from './deliverables.controller';
import { DeliverablesService } from './deliverables.service';
import { CloudinaryService } from './cloudinary.service';
import { ProjectsModule } from '../projects/projects.module';

@Module({
  imports: [ProjectsModule], // ✅ Pour injecter ProjectsService
  controllers: [DeliverablesController],
  providers: [DeliverablesService, CloudinaryService],
  exports: [DeliverablesService, CloudinaryService],
})
export class DeliverablesModule {}
