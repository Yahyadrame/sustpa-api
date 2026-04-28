import { SetMetadata } from '@nestjs/common';

// MODIFIÉ : RESPONSIBLE → RESPONSIBLE
export type AppRole =
  | 'ADMIN'
  | 'STUDENT'
  | 'TEACHER'
  | 'RESPONSIBLE' // Responsable Licence / Master / École Doctorale
  | 'JURY_MEMBER';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);
