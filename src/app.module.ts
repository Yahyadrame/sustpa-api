import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/adapters/handlebars.adapter';

import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from './modules/auth/guards/roles.guard';
import { UsersModule } from './modules/users/users.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { DeliverablesModule } from './modules/deliverables/deliverables.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { MeetModule } from './modules/meet/meet.module';
import { DefenseModule } from './modules/defense/defense.module';
import { ReportingModule } from './modules/reporting/reporting.module';
import { ProfileModule } from './modules/profile/profile.module';
import { SchedulerModule } from './modules/scheduler/scheduler.module';
import { ArchiveModule } from './modules/archive/archive.module';
import { AdminModule } from './modules/admin/admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),

    MailerModule.forRootAsync({
      useFactory: () => ({
        transport: {
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT),
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        },
        defaults: {
          from: process.env.MAIL_FROM,
        },
        template: {
          dir: process.cwd() + '/src/mail/templates',
          adapter: new HandlebarsAdapter(),
          options: {
            strict: true,
          },
        },
      }),
    }),

    DatabaseModule,
    AuthModule,
    UsersModule,
    ProjectsModule,
    DeliverablesModule,
    NotificationsModule,
    MeetModule,
    DefenseModule,
    ReportingModule,
    ProfileModule,
    SchedulerModule,
    ArchiveModule,
    AdminModule,
  ],

  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
