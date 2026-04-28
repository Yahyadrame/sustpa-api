"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subjectApplicationsRelations = exports.projectSubjectsRelations = exports.milestonesRelations = exports.projectsRelations = exports.subjectApplications = exports.projectSubjects = exports.milestones = exports.projects = exports.subjectStatusEnum = exports.applicationStatusEnum = exports.milestoneStatusEnum = exports.projectStatusEnum = exports.projectTypeEnum = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const drizzle_orm_1 = require("drizzle-orm");
const auth_schema_1 = require("./auth.schema");
exports.projectTypeEnum = (0, pg_core_1.pgEnum)('project_type', [
    'PFE',
    'MEMOIRE',
    'THESE',
]);
exports.projectStatusEnum = (0, pg_core_1.pgEnum)('project_status', [
    'PROPOSITION',
    'EN_COURS',
    'SOUMIS',
    'SOUTENU',
    'ARCHIVE',
]);
exports.milestoneStatusEnum = (0, pg_core_1.pgEnum)('milestone_status', [
    'PENDING',
    'IN_PROGRESS',
    'COMPLETED',
    'OVERDUE',
]);
exports.applicationStatusEnum = (0, pg_core_1.pgEnum)('application_status', [
    'PENDING',
    'ACCEPTED',
    'REJECTED',
]);
exports.subjectStatusEnum = (0, pg_core_1.pgEnum)('subject_status', [
    'PENDING_VALIDATION',
    'VALIDATED',
    'REJECTED',
    'CLOSED',
]);
exports.projects = (0, pg_core_1.pgTable)('projects', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    title: (0, pg_core_1.varchar)('title', { length: 255 }).notNull(),
    description: (0, pg_core_1.text)('description').notNull(),
    type: (0, exports.projectTypeEnum)('type').notNull(),
    status: (0, exports.projectStatusEnum)('status').notNull().default('PROPOSITION'),
    studentId: (0, pg_core_1.uuid)('student_id')
        .notNull()
        .references(() => auth_schema_1.users.id),
    supervisorId: (0, pg_core_1.uuid)('supervisor_id').references(() => auth_schema_1.users.id),
    rejectionReason: (0, pg_core_1.text)('rejection_reason'),
    academicYear: (0, pg_core_1.varchar)('academic_year', { length: 9 }).notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').notNull().defaultNow(),
});
exports.milestones = (0, pg_core_1.pgTable)('milestones', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    projectId: (0, pg_core_1.uuid)('project_id')
        .notNull()
        .references(() => exports.projects.id, { onDelete: 'cascade' }),
    title: (0, pg_core_1.varchar)('title', { length: 255 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    dueDate: (0, pg_core_1.timestamp)('due_date').notNull(),
    status: (0, exports.milestoneStatusEnum)('status').notNull().default('PENDING'),
    order: (0, pg_core_1.integer)('order').notNull().default(1),
    isFinal: (0, pg_core_1.boolean)('is_final').notNull().default(false),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').notNull().defaultNow(),
});
exports.projectSubjects = (0, pg_core_1.pgTable)('project_subjects', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    supervisorId: (0, pg_core_1.uuid)('supervisor_id')
        .notNull()
        .references(() => auth_schema_1.users.id),
    proposedByStudentId: (0, pg_core_1.uuid)('proposed_by_student_id').references(() => auth_schema_1.users.id),
    title: (0, pg_core_1.varchar)('title', { length: 255 }).notNull(),
    description: (0, pg_core_1.text)('description').notNull(),
    type: (0, exports.projectTypeEnum)('type').notNull(),
    validationStatus: (0, exports.subjectStatusEnum)('validation_status')
        .notNull()
        .default('PENDING_VALIDATION'),
    rejectionReason: (0, pg_core_1.text)('rejection_reason'),
    isAvailable: (0, pg_core_1.boolean)('is_available').notNull().default(false),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').notNull().defaultNow(),
});
exports.subjectApplications = (0, pg_core_1.pgTable)('subject_applications', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    subjectId: (0, pg_core_1.uuid)('subject_id')
        .notNull()
        .references(() => exports.projectSubjects.id, { onDelete: 'cascade' }),
    studentId: (0, pg_core_1.uuid)('student_id')
        .notNull()
        .references(() => auth_schema_1.users.id),
    message: (0, pg_core_1.text)('message'),
    status: (0, exports.applicationStatusEnum)('status').notNull().default('PENDING'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
exports.projectsRelations = (0, drizzle_orm_1.relations)(exports.projects, ({ one, many }) => ({
    student: one(auth_schema_1.users, {
        fields: [exports.projects.studentId],
        references: [auth_schema_1.users.id],
        relationName: 'student_projects',
    }),
    supervisor: one(auth_schema_1.users, {
        fields: [exports.projects.supervisorId],
        references: [auth_schema_1.users.id],
        relationName: 'supervisor_projects',
    }),
    milestones: many(exports.milestones),
}));
exports.milestonesRelations = (0, drizzle_orm_1.relations)(exports.milestones, ({ one }) => ({
    project: one(exports.projects, {
        fields: [exports.milestones.projectId],
        references: [exports.projects.id],
    }),
}));
exports.projectSubjectsRelations = (0, drizzle_orm_1.relations)(exports.projectSubjects, ({ one, many }) => ({
    supervisor: one(auth_schema_1.users, {
        fields: [exports.projectSubjects.supervisorId],
        references: [auth_schema_1.users.id],
        relationName: 'subject_supervisor',
    }),
    proposedByStudent: one(auth_schema_1.users, {
        fields: [exports.projectSubjects.proposedByStudentId],
        references: [auth_schema_1.users.id],
        relationName: 'subject_student_proposer',
    }),
    applications: many(exports.subjectApplications),
}));
exports.subjectApplicationsRelations = (0, drizzle_orm_1.relations)(exports.subjectApplications, ({ one }) => ({
    subject: one(exports.projectSubjects, {
        fields: [exports.subjectApplications.subjectId],
        references: [exports.projectSubjects.id],
    }),
    student: one(auth_schema_1.users, {
        fields: [exports.subjectApplications.studentId],
        references: [auth_schema_1.users.id],
    }),
}));
//# sourceMappingURL=projects.schema.js.map