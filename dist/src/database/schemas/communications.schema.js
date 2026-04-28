"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.meetSessionsRelations = exports.notifications = exports.meetSessions = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const drizzle_orm_1 = require("drizzle-orm");
const projects_schema_1 = require("./projects.schema");
const auth_schema_1 = require("./auth.schema");
exports.meetSessions = (0, pg_core_1.pgTable)('meet_sessions', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    projectId: (0, pg_core_1.uuid)('project_id')
        .notNull()
        .references(() => projects_schema_1.projects.id, { onDelete: 'cascade' }),
    supervisorId: (0, pg_core_1.uuid)('supervisor_id')
        .notNull()
        .references(() => auth_schema_1.users.id),
    studentId: (0, pg_core_1.uuid)('student_id')
        .notNull()
        .references(() => auth_schema_1.users.id),
    title: (0, pg_core_1.varchar)('title', { length: 255 }).notNull(),
    agenda: (0, pg_core_1.text)('agenda'),
    meetingLink: (0, pg_core_1.text)('meeting_link').notNull(),
    scheduledAt: (0, pg_core_1.timestamp)('scheduled_at').notNull(),
    durationMin: (0, pg_core_1.integer)('duration_min').notNull().default(60),
    isConfirmed: (0, pg_core_1.boolean)('is_confirmed').notNull().default(false),
    report: (0, pg_core_1.text)('report'),
    archivedAt: (0, pg_core_1.timestamp)('archived_at'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').notNull().defaultNow(),
});
exports.notifications = (0, pg_core_1.pgTable)('notifications', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    userId: (0, pg_core_1.uuid)('user_id')
        .notNull()
        .references(() => auth_schema_1.users.id, { onDelete: 'cascade' }),
    title: (0, pg_core_1.varchar)('title', { length: 255 }).notNull(),
    message: (0, pg_core_1.text)('message').notNull(),
    type: (0, pg_core_1.varchar)('type', { length: 50 }).notNull(),
    entityType: (0, pg_core_1.varchar)('entity_type', { length: 50 }),
    entityId: (0, pg_core_1.uuid)('entity_id'),
    isRead: (0, pg_core_1.boolean)('is_read').notNull().default(false),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
exports.meetSessionsRelations = (0, drizzle_orm_1.relations)(exports.meetSessions, ({ one }) => ({
    project: one(projects_schema_1.projects, {
        fields: [exports.meetSessions.projectId],
        references: [projects_schema_1.projects.id],
    }),
    supervisor: one(auth_schema_1.users, {
        fields: [exports.meetSessions.supervisorId],
        references: [auth_schema_1.users.id],
    }),
    student: one(auth_schema_1.users, {
        fields: [exports.meetSessions.studentId],
        references: [auth_schema_1.users.id],
    }),
}));
//# sourceMappingURL=communications.schema.js.map