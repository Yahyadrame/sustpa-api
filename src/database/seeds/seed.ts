import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../schemas/index';
import { users, refreshTokens } from '../schemas/auth.schema';
import { studentProfiles, teacherProfiles } from '../schemas/profiles.schema';
import { projects, milestones } from '../schemas/projects.schema';
import { getSeedData } from './seed-data';

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema });

  const { SEED_USERS } = await getSeedData();

  console.log('🌱 Seeding SUSTPA database…\n');

  // ── 1. Nettoyer dans l'ordre des dépendances ──────────────
  console.log('🗑  Nettoyage des tables…');
  await db.delete(milestones);
  await db.delete(projects);
  await db.delete(studentProfiles);
  await db.delete(teacherProfiles);
  await db.delete(refreshTokens);
  await db.delete(users);

  // ── 2. Compte admin ───────────────────────────────────────
  console.log('👤 Insertion du compte admin…');
  for (const user of SEED_USERS) {
    await db.insert(users).values(user).onConflictDoNothing();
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
