import { pgTable, uuid, varchar, timestamp, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './auth.schema';

// ─── Enums ───────────────────────────────────────────────────
export const academicLevelEnum = pgEnum('academic_level', [
  'LICENCE_1',
  'LICENCE_2',
  'LICENCE_3',
  'MASTER_1',
  'MASTER_2',
  'DOCTORAT',
]);

export const teacherGradeEnum = pgEnum('teacher_grade', [
  'ASSISTANT',
  'MAITRE_ASSISTANT',
  'MAITRE_CONF',
  'PROFESSEUR',
]);

// NOUVEAU : périmètre de responsabilité — null pour un simple enseignant
export const responsibleLevelEnum = pgEnum('responsible_level', [
  'LICENCE', // supervise tous les projets Licence (L1, L2, L3)
  'MASTER', // supervise tous les projets Master (M1, M2)
  'DOCTORAL', // supervise toutes les thèses
]);

// ─── Table student_profiles ───────────────────────────────────
export const studentProfiles = pgTable('student_profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' })
    .unique(),
  matricule: varchar('matricule', { length: 50 }).notNull().unique(),
  level: academicLevelEnum('level').notNull(),
  field: varchar('field', { length: 100 }).notNull(),
  promotion: varchar('promotion', { length: 20 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ─── Table teacher_profiles ───────────────────────────────────
export const teacherProfiles = pgTable('teacher_profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' })
    .unique(),
  grade: teacherGradeEnum('grade').notNull(),
  specialty: varchar('specialty', { length: 150 }).notNull(),
  department: varchar('department', { length: 100 }).notNull(),
  maxProjects: varchar('max_projects', { length: 3 }).notNull().default('5'),

  // NOUVEAU : niveau supervisé — null si simple TEACHER ou JURY_MEMBER
  // Obligatoire si role = RESPONSIBLE (vérifié dans le service)
  responsibleLevel: responsibleLevelEnum('responsible_level'),

  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ─── Relations ───────────────────────────────────────────────
export const studentProfilesRelations = relations(
  studentProfiles,
  ({ one }) => ({
    user: one(users, {
      fields: [studentProfiles.userId],
      references: [users.id],
    }),
  }),
);

export const teacherProfilesRelations = relations(
  teacherProfiles,
  ({ one }) => ({
    user: one(users, {
      fields: [teacherProfiles.userId],
      references: [users.id],
    }),
  }),
);
