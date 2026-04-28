import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { UsersModule } from '../users/users.module'; // 1. Importez le module des utilisateurs

@Module({
  imports: [UsersModule], // 2. Ajoutez-le ici
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
