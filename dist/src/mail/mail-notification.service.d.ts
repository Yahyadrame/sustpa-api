import { MailerService } from '@nestjs-modules/mailer';
export declare class MailNotificationService {
    private readonly mailer;
    constructor(mailer: MailerService);
    sendOtpCode(to: string, firstName: string, code: string): Promise<void>;
    sendForgotPassword(to: string, firstName: string, token: string): Promise<void>;
}
