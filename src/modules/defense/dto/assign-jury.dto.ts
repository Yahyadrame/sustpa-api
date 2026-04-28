import { z } from 'zod';

export const JuryRoleValues = [
  'PRESIDENT',
  'RAPPORTEUR',
  'EXAMINATEUR',
  'ENCADRANT',
] as const;

export type JuryRole = (typeof JuryRoleValues)[number];

export const AssignJuryMemberSchema = z.object({
  teacherId: z.string().uuid('ID enseignant invalide'),
  juryRole: z.enum(JuryRoleValues, {
    message: `Rôle invalide. Valeurs acceptées : ${JuryRoleValues.join(', ')}`,
  }),
});

export const AssignJurySchema = z.object({
  members: z
    .array(AssignJuryMemberSchema)
    .min(1, 'Au moins 1 membre de jury requis')
    .max(
      5,
      "Maximum 5 membres explicites (l'encadrant est ajouté automatiquement)",
    ),
});

export type AssignJuryDto = z.infer<typeof AssignJurySchema>;
