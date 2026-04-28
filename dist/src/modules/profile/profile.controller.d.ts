import { ProfileService } from './profile.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export declare class ProfileController {
    private readonly profileService;
    constructor(profileService: ProfileService);
    getMyProfile(user: JwtPayload): Promise<{
        profile: Record<string, unknown>;
    }>;
    updateMyProfile(user: JwtPayload, body: unknown): Promise<{
        profile: Record<string, unknown>;
    }>;
    uploadAvatar(user: JwtPayload, file: Express.Multer.File): Promise<{
        avatarUrl: string;
    }>;
    removeAvatar(user: JwtPayload): Promise<{
        message: string;
    }>;
}
