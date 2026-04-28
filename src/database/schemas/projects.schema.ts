import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  boolean,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './auth.schema';

// ─── Enums ───────────────────────────────────────────────────

export const projectTypeEnum = pgEnum('project_type', [
  'PFE',
  'MEMOIRE',
  'THESE',
]);

export const projectStatusEnum = pgEnum('project_status', [
  'PROPOSITION',
  'EN_COURS',
  'SOUMIS',
  'SOUTENU',
  'ARCHIVE',
]);

export const milestoneStatusEnum = pgEnum('milestone_status', [
  'PENDING',
  'IN_PROGRESS',
  'COMPLETED',
  'OVERDUE',
]);

export const applicationStatusEnum = pgEnum('application_status', [
  'PENDING',
  'ACCEPTED',
  'REJECTED',
]);

export const subjectStatusEnum = pgEnum('subject_status', [
  'PENDING_VALIDATION',
  'VALIDATED',
  'REJECTED',
  'CLOSED',
]);

// ─── Table projects ───────────────────────────────────────────
export const projects = pgTable('projects', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  type: projectTypeEnum('type').notNull(),
  status: projectStatusEnum('status').notNull().default('PROPOSITION'),
  studentId: uuid('student_id')
    .notNull()
    .references(() => users.id),
  supervisorId: uuid('supervisor_id').references(() => users.id),
  rejectionReason: text('rejection_reason'),
  academicYear: varchar('academic_year', { length: 9 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ─── Table milestones ─────────────────────────────────────────
export const milestones = pgTable('milestones', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  dueDate: timestamp('due_date').notNull(),
  status: milestoneStatusEnum('status').notNull().default('PENDING'),
  order: integer('order').notNull().default(1),
  // ✅ NOUVEAU — L'encadrant désigne explicitement le jalon de rendu final.
  // Quand un livrable de ce jalon est approuvé → projet passe à SOUMIS
  isFinal: boolean('is_final').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ─── Table project_subjects ───────────────────────────────────
export const projectSubjects = pgTable('project_subjects', {
  id: uuid('id').primaryKey().defaultRandom(),
  supervisorId: uuid('supervisor_id')
    .notNull()
    .references(() => users.id),
  proposedByStudentId: uuid('proposed_by_student_id').references(
    () => users.id,
  ),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  type: projectTypeEnum('type').notNull(),
  validationStatus: subjectStatusEnum('validation_status')
    .notNull()
    .default('PENDING_VALIDATION'),
  rejectionReason: text('rejection_reason'),
  isAvailable: boolean('is_available').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ─── Table subject_applications ───────────────────────────────
export const subjectApplications = pgTable('subject_applications', {
  id: uuid('id').primaryKey().defaultRandom(),
  subjectId: uuid('subject_id')
    .notNull()
    .references(() => projectSubjects.id, { onDelete: 'cascade' }),
  studentId: uuid('student_id')
    .notNull()
    .references(() => users.id),
  message: text('message'),
  status: applicationStatusEnum('status').notNull().default('PENDING'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Relations ────────────────────────────────────────────────
export const projectsRelations = relations(projects, ({ one, many }) => ({
  student: one(users, {
    fields: [projects.studentId],
    references: [users.id],
    relationName: 'student_projects',
  }),
  supervisor: one(users, {
    fields: [projects.supervisorId],
    references: [users.id],
    relationName: 'supervisor_projects',
  }),
  milestones: many(milestones),
}));

export const milestonesRelations = relations(milestones, ({ one }) => ({
  project: one(projects, {
    fields: [milestones.projectId],
    references: [projects.id],
  }),
}));

export const projectSubjectsRelations = relations(
  projectSubjects,
  ({ one, many }) => ({
    supervisor: one(users, {
      fields: [projectSubjects.supervisorId],
      references: [users.id],
      relationName: 'subject_supervisor',
    }),
    proposedByStudent: one(users, {
      fields: [projectSubjects.proposedByStudentId],
      references: [users.id],
      relationName: 'subject_student_proposer',
    }),
    applications: many(subjectApplications),
  }),
);

export const subjectApplicationsRelations = relations(
  subjectApplications,
  ({ one }) => ({
    subject: one(projectSubjects, {
      fields: [subjectApplications.subjectId],
      references: [projectSubjects.id],
    }),
    student: one(users, {
      fields: [subjectApplications.studentId],
      references: [users.id],
    }),
  }),
);
