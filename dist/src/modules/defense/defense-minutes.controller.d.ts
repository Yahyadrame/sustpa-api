import type { Response } from 'express';
import { DefenseMinutesService } from './defense-minutes.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export declare class DefenseMinutesController {
    private readonly defenseMinutesService;
    constructor(defenseMinutesService: DefenseMinutesService);
    generateMinutes(user: JwtPayload, id: string): Promise<void>;
    streamMinutes(user: JwtPayload, id: string, res: Response): Promise<import("@nestjs/common").StreamableFile>;
}
