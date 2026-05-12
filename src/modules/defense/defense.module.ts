import { Module } from '@nestjs/common';
import { DefenseController } from './defense.controller';
import { DefenseService } from './defense.service';
import { DefenseMinutesController } from './defense-minutes.controller';
import { DefenseMinutesService } from './defense-minutes.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [DefenseController, DefenseMinutesController],
  providers: [DefenseService, DefenseMinutesService],
  exports: [DefenseService, DefenseMinutesService],
})
export class DefenseModule {}
