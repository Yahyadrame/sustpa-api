import { ArchiveService } from './archive.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
export declare class ArchiveController {
    private readonly archiveService;
    constructor(archiveService: ArchiveService);
    findAll(user: JwtPayload): Promise<{
        id: string;
        title: string;
        type: "PFE" | "MEMOIRE" | "THESE";
        academicYear: string;
        updatedAt: Date;
        studentName: string | null;
        studentLastName: string | null;
    }[]>;
    archiveProject(user: JwtPayload, id: string, body: unknown): Promise<{
        message: string;
    }>;
}
