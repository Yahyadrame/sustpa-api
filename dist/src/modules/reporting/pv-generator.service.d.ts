import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schemas/index';
export declare class PVGeneratorService {
    private readonly db;
    constructor(db: NodePgDatabase<typeof schema>);
    getPVData(defenseId: string): Promise<{
        institution: {
            name: string;
            department: string;
        };
        student: {
            fullName: string;
            matricule: string;
            specialization: string;
        };
        project: {
            title: string;
            supervisor: string;
        };
        defense: {
            date: Date | null;
            room: string | null;
            grade: number | null;
            mention: string;
        };
        jury: {
            president: string;
            rapporteurs: string[];
            examinateurs: string[];
            encadrant: string;
        };
    }>;
    private calculateMention;
}
