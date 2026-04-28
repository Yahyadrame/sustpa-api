import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  doublePrecision,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { projects } from './projects.schema';
import { users } from './auth.schema';

// ✅ NOUVEAU — Rôles officiels d'un membre de jury
export const juryRoleEnum = pgEnum('jury_role', [
  'PRESIDENT', // 1 seul obligatoire par soutenance
  'RAPPORTEUR', // 1 ou plusieurs
  'EXAMINATEUR', // 1 ou plusieurs
  'ENCADRANT', // auto-assigné = supervisorId du projet
]);

// ─── Table defenses (soutenances) ─────────────────────────────
export const defenses = pgTable('defenses', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id)
    .unique(),
  room: varchar('room', { length: 100 }),
  scheduledAt: timestamp('scheduled_at'),
  finalGrade: doublePrecision('final_grade'),
  remarks: text('remarks'),
  minutesUrl: text('minutes_url'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ─── Table jury_members ───────────────────────────────────────
export const juryMembers = pgTable('jury_members', {
  id: uuid('id').primaryKey().defaultRandom(),
  defenseId: uuid('defense_id')
    .notNull()
    .references(() => defenses.id, { onDelete: 'cascade' }),
  teacherId: uuid('teacher_id')
    .notNull()
    .references(() => users.id),

  // ✅ NOUVEAU — Rôle explicite dans le jury
  juryRole: juryRoleEnum('jury_role').notNull().default('EXAMINATEUR'),

  grade: doublePrecision('grade'),
  comment: text('comment'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Relations ───────────────────────────────────────────────
export const defensesRelations = relations(defenses, ({ one, many }) => ({
  project: one(projects, {
    fields: [defenses.projectId],
    references: [projects.id],
  }),
  juryMembers: many(juryMembers),
}));

export const juryMembersRelations = relations(juryMembers, ({ one }) => ({
  defense: one(defenses, {
    fields: [juryMembers.defenseId],
    references: [defenses.id],
  }),
  teacher: one(users, {
    fields: [juryMembers.teacherId],
    references: [users.id],
  }),
}));
