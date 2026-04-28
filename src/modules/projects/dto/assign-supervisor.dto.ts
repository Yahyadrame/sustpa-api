import { z } from 'zod';

export const AssignSupervisorSchema = z.object({
  supervisorId: z.string().uuid('ID superviseur invalide'),
});

export type AssignSupervisorDto = z.infer<typeof AssignSupervisorSchema>;
