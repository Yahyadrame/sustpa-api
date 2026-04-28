export type AppRole = 'ADMIN' | 'STUDENT' | 'TEACHER' | 'RESPONSIBLE' | 'JURY_MEMBER';
export declare const ROLES_KEY = "roles";
export declare const Roles: (...roles: AppRole[]) => import("@nestjs/common").CustomDecorator<string>;
