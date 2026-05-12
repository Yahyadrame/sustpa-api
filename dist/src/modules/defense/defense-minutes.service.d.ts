import { StreamableFile } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schemas/index';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export declare class DefenseMinutesService {
    private readonly db;
    private readonly config;
    private readonly logger;
    constructor(db: NodePgDatabase<typeof schema>, config: ConfigService);
    private checkResponsibleAccess;
    generateMinutes(actor: JwtPayload, defenseId: string): Promise<void>;
    streamMinutes(actor: JwtPayload, defenseId: string): Promise<StreamableFile>;
}
