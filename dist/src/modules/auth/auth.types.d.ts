import type { AppRole } from './decorators/roles.decorator';
export interface TokenPair {
    accessToken: string;
    refreshToken: string;
}
export interface AuthResponse extends TokenPair {
    requiresPasswordChange: boolean;
    user: {
        id: string;
        email: string;
        firstName: string;
        lastName: string;
        role: AppRole;
    };
}
