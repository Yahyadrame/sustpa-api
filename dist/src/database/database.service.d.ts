import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schemas/index';
export declare class DatabaseService {
    readonly db: NodePgDatabase<typeof schema>;
    constructor(db: NodePgDatabase<typeof schema>);
}
