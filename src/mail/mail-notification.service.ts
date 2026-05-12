import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailNotificationService {
  constructor(private readonly mailer: MailerService) {}

  async sendOtpCode(to: string, firstName: string, code: string) {
    await this.mailer.sendMail({
      to,
      subject: 'Sécurisation de votre accès SUSTPA : Code de vérification',
      template: 'otp',
      context: { firstName, code },
    });
  }

  async sendForgotPassword(to: string, firstName: string, token: string) {
    await this.mailer.sendMail({
      to,
      subject: 'SUSTPA — Réinitialisation de mot de passe',
      template: 'forgot-password',
      context: { firstName, resetLink: `${process.env.FRONTEND_URL}/reset-password?token=${token}` },
    });
  }
}
