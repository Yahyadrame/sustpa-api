"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.juryMembersRelations = exports.defensesRelations = exports.juryMembers = exports.defenses = exports.juryRoleEnum = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const drizzle_orm_1 = require("drizzle-orm");
const projects_schema_1 = require("./projects.schema");
const auth_schema_1 = require("./auth.schema");
exports.juryRoleEnum = (0, pg_core_1.pgEnum)('jury_role', [
    'PRESIDENT',
    'RAPPORTEUR',
    'EXAMINATEUR',
    'ENCADRANT',
]);
exports.defenses = (0, pg_core_1.pgTable)('defenses', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    projectId: (0, pg_core_1.uuid)('project_id')
        .notNull()
        .references(() => projects_schema_1.projects.id)
        .unique(),
    room: (0, pg_core_1.varchar)('room', { length: 100 }),
    scheduledAt: (0, pg_core_1.timestamp)('scheduled_at'),
    finalGrade: (0, pg_core_1.doublePrecision)('final_grade'),
    remarks: (0, pg_core_1.text)('remarks'),
    minutesUrl: (0, pg_core_1.text)('minutes_url'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').notNull().defaultNow(),
});
exports.juryMembers = (0, pg_core_1.pgTable)('jury_members', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    defenseId: (0, pg_core_1.uuid)('defense_id')
        .notNull()
        .references(() => exports.defenses.id, { onDelete: 'cascade' }),
    teacherId: (0, pg_core_1.uuid)('teacher_id')
        .notNull()
        .references(() => auth_schema_1.users.id),
    juryRole: (0, exports.juryRoleEnum)('jury_role').notNull().default('EXAMINATEUR'),
    grade: (0, pg_core_1.doublePrecision)('grade'),
    comment: (0, pg_core_1.text)('comment'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
exports.defensesRelations = (0, drizzle_orm_1.relations)(exports.defenses, ({ one, many }) => ({
    project: one(projects_schema_1.projects, {
        fields: [exports.defenses.projectId],
        references: [projects_schema_1.projects.id],
    }),
    juryMembers: many(exports.juryMembers),
}));
exports.juryMembersRelations = (0, drizzle_orm_1.relations)(exports.juryMembers, ({ one }) => ({
    defense: one(exports.defenses, {
        fields: [exports.juryMembers.defenseId],
        references: [exports.defenses.id],
    }),
    teacher: one(auth_schema_1.users, {
        fields: [exports.juryMembers.teacherId],
        references: [auth_schema_1.users.id],
    }),
}));
//# sourceMappingURL=jury.schema.js.map