import { Injectable, Inject } from '@nestjs/common'
import { Pool, type QueryResultRow } from 'pg'
export const makePool = () => new Pool(process.env.DATABASE_URL ? { connectionString: process.env.DATABASE_URL } :
  { host: process.env.PGHOST ?? '/tmp', port: Number(process.env.PGPORT ?? 5433), user: process.env.PGUSER ?? 'postgres', database: process.env.PGDATABASE ?? 'yatrasetu' })
@Injectable()
export class PgService {
  pool = makePool()
  async q<T extends QueryResultRow = any>(sql: string, args: unknown[] = []): Promise<T[]> { return (await this.pool.query<T>(sql, args)).rows }
  async one<T extends QueryResultRow = any>(sql: string, args: unknown[] = []): Promise<T | null> { return (await this.q<T>(sql, args))[0] ?? null }
  async onModuleDestroy() { await this.pool.end() }
}
export const Pg = () => Inject(PgService)
