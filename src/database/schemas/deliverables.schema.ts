import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { milestones, projects } from './projects.schema';
import { users } from './auth.schema';

// ─── Enums ───────────────────────────────────────────────────
export const deliverableStatusEnum = pgEnum('deliverable_status', [
  'PENDING',
  'APPROVED',
  'REVISION_REQUESTED',
  // CORRECTION : 'SUBMITTED' supprimé — statut initial = PENDING (cohérent avec service + frontend)
]);

// ─── Table deliverables ───────────────────────────────────────
export const deliverables = pgTable('deliverables', {
  id: uuid('id').primaryKey().defaultRandom(),
  milestoneId: uuid('milestone_id')
    .notNull()
    .references(() => milestones.id, { onDelete: 'cascade' }),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id),
  studentId: uuid('student_id')
    .notNull()
    .references(() => users.id),
  title: varchar('title', { length: 255 }).notNull(),
  version: integer('version').notNull().default(1),
  fileUrl: text('file_url').notNull(),
  filePublicId: text('file_public_id').notNull(),
  // CORRECTION : notNull() + cohérence avec le type frontend (number, pas string)
  fileSize: integer('file_size').notNull().default(0),
  mimeType: varchar('mime_type', { length: 100 }).notNull().default(''),
  // CORRECTION : default 'PENDING' (le service insère 'PENDING', jamais 'SUBMITTED')
  status: deliverableStatusEnum('status').notNull().default('PENDING'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ─── Table deliverable_reviews ────────────────────────────────
// CORRECTION : colonne `type` ajoutée pour distinguer décision vs commentaire libre
// Cela évite de polluer les reviews avec des faux statuts lors d'un simple commentaire
export const deliverableReviews = pgTable('deliverable_reviews', {
  id: uuid('id').primaryKey().defaultRandom(),
  deliverableId: uuid('deliverable_id')
    .notNull()
    .references(() => deliverables.id, { onDelete: 'cascade' }),
  reviewerId: uuid('reviewer_id')
    .notNull()
    .references(() => users.id),
  // CORRECTION : nullable — null = commentaire libre (pas une décision de validation)
  status: deliverableStatusEnum('status'),
  comment: text('comment'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Table audit_logs ─────────────────────────────────────────
export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  actorId: uuid('actor_id')
    .notNull()
    .references(() => users.id),
  action: varchar('action', { length: 100 }).notNull(),
  entityType: varchar('entity_type', { length: 50 }).notNull(),
  entityId: uuid('entity_id').notNull(),
  metadata: text('metadata'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Relations ────────────────────────────────────────────────

export const deliverablesRelations = relations(
  deliverables,
  ({ one, many }) => ({
    milestone: one(milestones, {
      fields: [deliverables.milestoneId],
      references: [milestones.id],
    }),
    project: one(projects, {
      fields: [deliverables.projectId],
      references: [projects.id],
    }),
    student: one(users, {
      fields: [deliverables.studentId],
      references: [users.id],
    }),
    reviews: many(deliverableReviews),
  }),
);

export const deliverableReviewsRelations = relations(
  deliverableReviews,
  ({ one }) => ({
    deliverable: one(deliverables, {
      fields: [deliverableReviews.deliverableId],
      references: [deliverables.id],
    }),
    reviewer: one(users, {
      fields: [deliverableReviews.reviewerId],
      references: [users.id],
    }),
  }),
);

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  actor: one(users, {
    fields: [auditLogs.actorId],
    references: [users.id],
  }),
}));
