import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  boolean,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { projects } from './projects.schema';
import { users } from './auth.schema';

// ─── Table meet_sessions ──────────────────────────────────────
export const meetSessions = pgTable('meet_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  supervisorId: uuid('supervisor_id')
    .notNull()
    .references(() => users.id),
  studentId: uuid('student_id')
    .notNull()
    .references(() => users.id),
  title: varchar('title', { length: 255 }).notNull(),
  agenda: text('agenda'),
  meetingLink: text('meeting_link').notNull(),
  scheduledAt: timestamp('scheduled_at').notNull(),
  durationMin: integer('duration_min').notNull().default(60),
  isConfirmed: boolean('is_confirmed').notNull().default(false),
  report: text('report'), // compte-rendu saisi après séance
  archivedAt: timestamp('archived_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ─── Table notifications ──────────────────────────────────────
export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  message: text('message').notNull(),
  type: varchar('type', { length: 50 }).notNull(), // DEADLINE | VALIDATION | MEET | SYSTEM
  entityType: varchar('entity_type', { length: 50 }),
  entityId: uuid('entity_id'),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Relations ───────────────────────────────────────────────
export const meetSessionsRelations = relations(meetSessions, ({ one }) => ({
  project: one(projects, {
    fields: [meetSessions.projectId],
    references: [projects.id],
  }),
  supervisor: one(users, {
    fields: [meetSessions.supervisorId],
    references: [users.id],
  }),
  student: one(users, {
    fields: [meetSessions.studentId],
    references: [users.id],
  }),
}));
