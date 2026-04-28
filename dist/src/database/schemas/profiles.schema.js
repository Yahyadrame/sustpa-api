"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.teacherProfilesRelations = exports.studentProfilesRelations = exports.teacherProfiles = exports.studentProfiles = exports.responsibleLevelEnum = exports.teacherGradeEnum = exports.academicLevelEnum = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const drizzle_orm_1 = require("drizzle-orm");
const auth_schema_1 = require("./auth.schema");
exports.academicLevelEnum = (0, pg_core_1.pgEnum)('academic_level', [
    'LICENCE_1',
    'LICENCE_2',
    'LICENCE_3',
    'MASTER_1',
    'MASTER_2',
    'DOCTORAT',
]);
exports.teacherGradeEnum = (0, pg_core_1.pgEnum)('teacher_grade', [
    'ASSISTANT',
    'MAITRE_ASSISTANT',
    'MAITRE_CONF',
    'PROFESSEUR',
]);
exports.responsibleLevelEnum = (0, pg_core_1.pgEnum)('responsible_level', [
    'LICENCE',
    'MASTER',
    'DOCTORAL',
]);
exports.studentProfiles = (0, pg_core_1.pgTable)('student_profiles', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    userId: (0, pg_core_1.uuid)('user_id')
        .notNull()
        .references(() => auth_schema_1.users.id, { onDelete: 'cascade' })
        .unique(),
    matricule: (0, pg_core_1.varchar)('matricule', { length: 50 }).notNull().unique(),
    level: (0, exports.academicLevelEnum)('level').notNull(),
    field: (0, pg_core_1.varchar)('field', { length: 100 }).notNull(),
    promotion: (0, pg_core_1.varchar)('promotion', { length: 20 }).notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').notNull().defaultNow(),
});
exports.teacherProfiles = (0, pg_core_1.pgTable)('teacher_profiles', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    userId: (0, pg_core_1.uuid)('user_id')
        .notNull()
        .references(() => auth_schema_1.users.id, { onDelete: 'cascade' })
        .unique(),
    grade: (0, exports.teacherGradeEnum)('grade').notNull(),
    specialty: (0, pg_core_1.varchar)('specialty', { length: 150 }).notNull(),
    department: (0, pg_core_1.varchar)('department', { length: 100 }).notNull(),
    maxProjects: (0, pg_core_1.varchar)('max_projects', { length: 3 }).notNull().default('5'),
    responsibleLevel: (0, exports.responsibleLevelEnum)('responsible_level'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').notNull().defaultNow(),
});
exports.studentProfilesRelations = (0, drizzle_orm_1.relations)(exports.studentProfiles, ({ one }) => ({
    user: one(auth_schema_1.users, {
        fields: [exports.studentProfiles.userId],
        references: [auth_schema_1.users.id],
    }),
}));
exports.teacherProfilesRelations = (0, drizzle_orm_1.relations)(exports.teacherProfiles, ({ one }) => ({
    user: one(auth_schema_1.users, {
        fields: [exports.teacherProfiles.userId],
        references: [auth_schema_1.users.id],
    }),
}));
//# sourceMappingURL=profiles.schema.js.map