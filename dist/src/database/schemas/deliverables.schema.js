"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditLogsRelations = exports.deliverableReviewsRelations = exports.deliverablesRelations = exports.auditLogs = exports.deliverableReviews = exports.deliverables = exports.deliverableStatusEnum = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const drizzle_orm_1 = require("drizzle-orm");
const projects_schema_1 = require("./projects.schema");
const auth_schema_1 = require("./auth.schema");
exports.deliverableStatusEnum = (0, pg_core_1.pgEnum)('deliverable_status', [
    'PENDING',
    'APPROVED',
    'REVISION_REQUESTED',
]);
exports.deliverables = (0, pg_core_1.pgTable)('deliverables', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    milestoneId: (0, pg_core_1.uuid)('milestone_id')
        .notNull()
        .references(() => projects_schema_1.milestones.id, { onDelete: 'cascade' }),
    projectId: (0, pg_core_1.uuid)('project_id')
        .notNull()
        .references(() => projects_schema_1.projects.id),
    studentId: (0, pg_core_1.uuid)('student_id')
        .notNull()
        .references(() => auth_schema_1.users.id),
    title: (0, pg_core_1.varchar)('title', { length: 255 }).notNull(),
    version: (0, pg_core_1.integer)('version').notNull().default(1),
    fileUrl: (0, pg_core_1.text)('file_url').notNull(),
    filePublicId: (0, pg_core_1.text)('file_public_id').notNull(),
    fileSize: (0, pg_core_1.integer)('file_size').notNull().default(0),
    mimeType: (0, pg_core_1.varchar)('mime_type', { length: 100 }).notNull().default(''),
    status: (0, exports.deliverableStatusEnum)('status').notNull().default('PENDING'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').notNull().defaultNow(),
});
exports.deliverableReviews = (0, pg_core_1.pgTable)('deliverable_reviews', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    deliverableId: (0, pg_core_1.uuid)('deliverable_id')
        .notNull()
        .references(() => exports.deliverables.id, { onDelete: 'cascade' }),
    reviewerId: (0, pg_core_1.uuid)('reviewer_id')
        .notNull()
        .references(() => auth_schema_1.users.id),
    status: (0, exports.deliverableStatusEnum)('status'),
    comment: (0, pg_core_1.text)('comment'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
exports.auditLogs = (0, pg_core_1.pgTable)('audit_logs', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    actorId: (0, pg_core_1.uuid)('actor_id')
        .notNull()
        .references(() => auth_schema_1.users.id),
    action: (0, pg_core_1.varchar)('action', { length: 100 }).notNull(),
    entityType: (0, pg_core_1.varchar)('entity_type', { length: 50 }).notNull(),
    entityId: (0, pg_core_1.uuid)('entity_id').notNull(),
    metadata: (0, pg_core_1.text)('metadata'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
exports.deliverablesRelations = (0, drizzle_orm_1.relations)(exports.deliverables, ({ one, many }) => ({
    milestone: one(projects_schema_1.milestones, {
        fields: [exports.deliverables.milestoneId],
        references: [projects_schema_1.milestones.id],
    }),
    project: one(projects_schema_1.projects, {
        fields: [exports.deliverables.projectId],
        references: [projects_schema_1.projects.id],
    }),
    student: one(auth_schema_1.users, {
        fields: [exports.deliverables.studentId],
        references: [auth_schema_1.users.id],
    }),
    reviews: many(exports.deliverableReviews),
}));
exports.deliverableReviewsRelations = (0, drizzle_orm_1.relations)(exports.deliverableReviews, ({ one }) => ({
    deliverable: one(exports.deliverables, {
        fields: [exports.deliverableReviews.deliverableId],
        references: [exports.deliverables.id],
    }),
    reviewer: one(auth_schema_1.users, {
        fields: [exports.deliverableReviews.reviewerId],
        references: [auth_schema_1.users.id],
    }),
}));
exports.auditLogsRelations = (0, drizzle_orm_1.relations)(exports.auditLogs, ({ one }) => ({
    actor: one(auth_schema_1.users, {
        fields: [exports.auditLogs.actorId],
        references: [auth_schema_1.users.id],
    }),
}));
//# sourceMappingURL=deliverables.schema.js.map