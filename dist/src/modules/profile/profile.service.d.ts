import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schemas/index';
import { CloudinaryService } from '../deliverables/cloudinary.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { UpdateProfileDto } from './dto/update-profile.dto';
export declare class ProfileService {
    private readonly db;
    private readonly cloudinary;
    constructor(db: NodePgDatabase<typeof schema>, cloudinary: CloudinaryService);
    getMyProfile(actor: JwtPayload): Promise<{
        profile: Record<string, unknown>;
    }>;
    updateMyProfile(actor: JwtPayload, dto: UpdateProfileDto): Promise<{
        profile: Record<string, unknown>;
    }>;
    uploadAvatar(actor: JwtPayload, file: Express.Multer.File): Promise<{
        avatarUrl: string;
    }>;
    removeAvatar(actor: JwtPayload): Promise<{
        message: string;
    }>;
}
