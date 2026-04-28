import { z } from 'zod';

export const SendEmailSchema = z.object({
  userIds: z.array(z.string().uuid()).min(1),
  subject: z.string().min(3).max(255),
  message: z.string().min(10),
});

export type SendEmailDto = z.infer<typeof SendEmailSchema>;
