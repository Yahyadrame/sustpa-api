import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DRIZZLE_TOKEN } from './database.module';
import * as schema from '../database/schemas/index';

@Injectable()
export class DatabaseService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    public readonly db: NodePgDatabase<typeof schema>,
  ) {}
}
