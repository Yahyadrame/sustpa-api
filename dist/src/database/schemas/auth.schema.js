"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailVerificationCodesRelations = exports.passwordResetsRelations = exports.refreshTokensRelations = exports.usersRelations = exports.emailVerificationCodes = exports.passwordResets = exports.refreshTokens = exports.users = exports.roleEnum = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const drizzle_orm_1 = require("drizzle-orm");
const profiles_schema_1 = require("./profiles.schema");
exports.roleEnum = (0, pg_core_1.pgEnum)('role', [
    'ADMIN',
    'STUDENT',
    'TEACHER',
    'RESPONSIBLE',
    'JURY_MEMBER',
]);
exports.users = (0, pg_core_1.pgTable)('users', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    firstName: (0, pg_core_1.varchar)('first_name', { length: 100 }).notNull(),
    lastName: (0, pg_core_1.varchar)('last_name', { length: 100 }).notNull(),
    email: (0, pg_core_1.varchar)('email', { length: 255 }).notNull().unique(),
    passwordHash: (0, pg_core_1.text)('password_hash').notNull(),
    role: (0, exports.roleEnum)('role').notNull().default('STUDENT'),
    isFirstLogin: (0, pg_core_1.boolean)('is_first_login').notNull().default(true),
    isActive: (0, pg_core_1.boolean)('is_active').notNull().default(true),
    avatarUrl: (0, pg_core_1.text)('avatar_url'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').notNull().defaultNow(),
});
exports.refreshTokens = (0, pg_core_1.pgTable)('refresh_tokens', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    userId: (0, pg_core_1.uuid)('user_id')
        .notNull()
        .references(() => exports.users.id, { onDelete: 'cascade' }),
    token: (0, pg_core_1.text)('token').notNull().unique(),
    expiresAt: (0, pg_core_1.timestamp)('expires_at').notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
exports.passwordResets = (0, pg_core_1.pgTable)('password_resets', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    userId: (0, pg_core_1.uuid)('user_id')
        .notNull()
        .references(() => exports.users.id, { onDelete: 'cascade' }),
    token: (0, pg_core_1.text)('token').notNull().unique(),
    expiresAt: (0, pg_core_1.timestamp)('expires_at').notNull(),
    usedAt: (0, pg_core_1.timestamp)('used_at'),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
exports.emailVerificationCodes = (0, pg_core_1.pgTable)('email_verification_codes', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    userId: (0, pg_core_1.uuid)('user_id')
        .notNull()
        .references(() => exports.users.id, { onDelete: 'cascade' }),
    codeHash: (0, pg_core_1.text)('code_hash').notNull(),
    expiresAt: (0, pg_core_1.timestamp)('expires_at').notNull(),
    usedAt: (0, pg_core_1.timestamp)('used_at'),
    attempts: (0, pg_core_1.integer)('attempts').notNull().default(0),
    createdAt: (0, pg_core_1.timestamp)('created_at').notNull().defaultNow(),
});
exports.usersRelations = (0, drizzle_orm_1.relations)(exports.users, ({ many, one }) => ({
    refreshTokens: many(exports.refreshTokens),
    passwordResets: many(exports.passwordResets),
    emailVerificationCodes: many(exports.emailVerificationCodes),
    profile: one(profiles_schema_1.studentProfiles, {
        fields: [exports.users.id],
        references: [profiles_schema_1.studentProfiles.userId],
        relationName: 'user_profile',
    }),
}));
exports.refreshTokensRelations = (0, drizzle_orm_1.relations)(exports.refreshTokens, ({ one }) => ({
    user: one(exports.users, { fields: [exports.refreshTokens.userId], references: [exports.users.id] }),
}));
exports.passwordResetsRelations = (0, drizzle_orm_1.relations)(exports.passwordResets, ({ one }) => ({
    user: one(exports.users, { fields: [exports.passwordResets.userId], references: [exports.users.id] }),
}));
exports.emailVerificationCodesRelations = (0, drizzle_orm_1.relations)(exports.emailVerificationCodes, ({ one }) => ({
    user: one(exports.users, {
        fields: [exports.emailVerificationCodes.userId],
        references: [exports.users.id],
    }),
}));
//# sourceMappingURL=auth.schema.js.map