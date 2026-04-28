"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const pg_1 = require("pg");
const schema = __importStar(require("../schemas/index"));
const auth_schema_1 = require("../schemas/auth.schema");
const profiles_schema_1 = require("../schemas/profiles.schema");
const projects_schema_1 = require("../schemas/projects.schema");
const seed_data_1 = require("./seed-data");
async function main() {
    const pool = new pg_1.Pool({ connectionString: process.env.DATABASE_URL });
    const db = (0, node_postgres_1.drizzle)(pool, { schema });
    const { SEED_USERS } = await (0, seed_data_1.getSeedData)();
    console.log('🌱 Seeding SUSTPA database…\n');
    console.log('🗑  Nettoyage des tables…');
    await db.delete(projects_schema_1.milestones);
    await db.delete(projects_schema_1.projects);
    await db.delete(profiles_schema_1.studentProfiles);
    await db.delete(profiles_schema_1.teacherProfiles);
    await db.delete(auth_schema_1.refreshTokens);
    await db.delete(auth_schema_1.users);
    console.log('👤 Insertion du compte admin…');
    for (const user of SEED_USERS) {
        await db.insert(auth_schema_1.users).values(user).onConflictDoNothing();
    }
    console.log(`   ✓ ${SEED_USERS.length} utilisateur`);
    console.log('\n✅ Seed terminé avec succès !\n');
    console.log('━'.repeat(50));
    console.log('Compte administrateur (mot de passe : password123)');
    console.log('━'.repeat(50));
    console.log('  Admin              admin@sustpa.sn');
    console.log('━'.repeat(50));
    await pool.end();
    process.exit(0);
}
main().catch((err) => {
    console.error('❌ Seed échoué :', err);
    process.exit(1);
});
//# sourceMappingURL=seed.js.map