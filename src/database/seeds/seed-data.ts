// Données de démonstration SUSTPA — Admin uniquement
import * as bcrypt from 'bcryptjs';

export async function getSeedData() {
  const HASH: string = await bcrypt.hash('password123', 12);

  const SEED_USERS = [
    {
      id: 'a0000000-0000-0000-0000-000000000001',
      firstName: 'Super',
      lastName: 'Admin',
      email: 'admin@sustpa.sn',
      passwordHash: HASH,
      role: 'ADMIN' as const,
      isActive: true,
      isFirstLogin: false,
    },
  ];

  return {
    SEED_USERS,
    SEED_TEACHER_PROFILES: [],
    SEED_STUDENT_PROFILES: [],
    SEED_PROJECTS: [],
    SEED_MILESTONES: [],
  };
}
