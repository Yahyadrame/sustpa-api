import { z } from 'zod';

export const ChangeAvatarSchema = z.object({
  avatarUrl: z.string().url('URL invalide'),
});

export type ChangeAvatarDto = z.infer<typeof ChangeAvatarSchema>;
