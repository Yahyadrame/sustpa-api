import { Module } from '@nestjs/common';
import { DefenseController } from './defense.controller';
import { DefenseService } from './defense.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [DefenseController],
  providers: [DefenseService],
  exports: [DefenseService],
})
export class DefenseModule {}
