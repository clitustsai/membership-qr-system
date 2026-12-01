import pg from 'pg';
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';

const { Pool } = pg;

export interface DBClient {
  query<T = any>(sql: string, params?: any[]): Promise<T[]>;
  queryOne<T = any>(sql: string, params?: any[]): Promise<T | null>;
  execute(sql: string, params?: any[]): Promise<{ rowCount: number }>;
  transaction<T>(cb: (tx: DBClient) => Promise<T>): Promise<T>;
  isPostgres: boolean;
}

class PostgresDB implements DBClient {
  private pool: pg.Pool;
  public isPostgres = true;

  constructor(connectionString: string) {
    this.pool = new Pool({
      connectionString,
      ssl: connectionString.includes('supabase.com') ? { rejectUnauthorized: false } : undefined,
    });
  }

  async query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    const res = await this.pool.query(sql, params);
    return res.rows as T[];
  }

  async queryOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
    const rows = await this.query<T>(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  async execute(sql: string, params: any[] = []): Promise<{ rowCount: number }> {
    const res = await this.pool.query(sql, params);
    return { rowCount: res.rowCount || 0 };
  }

  async transaction<T>(cb: (tx: DBClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const txClient: DBClient = {
        isPostgres: true,
        query: async (sql, params = []) => {
          const res = await client.query(sql, params);
          return res.rows;
        },
        queryOne: async (sql, params = []) => {
          const res = await client.query(sql, params);
          return res.rows.length > 0 ? res.rows[0] : null;
        },
        execute: async (sql, params = []) => {
          const res = await client.query(sql, params);
          return { rowCount: res.rowCount || 0 };
        },
        transaction: () => {
          throw new Error('Nested transactions not supported');
        },
      };
      const result = await cb(txClient);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

class SQLiteDB implements DBClient {
  private db: Database.Database;
  public isPostgres = false;

  constructor(filePath: string) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    this.db = new Database(filePath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
  }

  private transformSqlAndParams(sql: string, params: any[]): { sql: string; params: any[] } {
    const expandedParams: any[] = [];
    const transformedSql = sql.replace(/\$(\d+)/g, (_, numStr) => {
      const idx = parseInt(numStr, 10) - 1;
      expandedParams.push(params[idx]);
      return '?';
    });
    return {
      sql: transformedSql,
      params: this.prepareParams(expandedParams.length > 0 ? expandedParams : params),
    };
  }

  private parseRow(row: any): any {
    if (!row) return null;
    const parsed = { ...row };
    // Auto parse JSON fields if string
    for (const key of Object.keys(parsed)) {
      if (typeof parsed[key] === 'string' && (parsed[key].startsWith('{') || parsed[key].startsWith('['))) {
        try {
          parsed[key] = JSON.parse(parsed[key]);
        } catch {
          // keep as string
        }
      }
      // SQLite stores boolean as 1/0
      if (key === 'is_active' || key === 'is_used') {
        parsed[key] = Boolean(parsed[key]);
      }
    }
    return parsed;
  }

  private prepareParams(params: any[]): any[] {
    return params.map(p => {
      if (p !== null && typeof p === 'object' && !(p instanceof Date)) {
        return JSON.stringify(p);
      }
      if (p instanceof Date) {
        return p.toISOString();
      }
      return p;
    });
  }

  async query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    const { sql: transformed, params: prepared } = this.transformSqlAndParams(sql, params);
    const stmt = this.db.prepare(transformed);
    const rows = stmt.all(...prepared);
    return rows.map(r => this.parseRow(r)) as T[];
  }

  async queryOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
    const { sql: transformed, params: prepared } = this.transformSqlAndParams(sql, params);
    const stmt = this.db.prepare(transformed);
    const row = stmt.get(...prepared);
    return row ? (this.parseRow(row) as T) : null;
  }

  async execute(sql: string, params: any[] = []): Promise<{ rowCount: number }> {
    const { sql: transformed, params: prepared } = this.transformSqlAndParams(sql, params);
    const stmt = this.db.prepare(transformed);
    const res = stmt.run(...prepared);
    return { rowCount: res.changes };
  }

  async transaction<T>(cb: (tx: DBClient) => Promise<T>): Promise<T> {
    this.db.prepare('BEGIN IMMEDIATE').run();
    try {
      const result = await cb(this);
      this.db.prepare('COMMIT').run();
      return result;
    } catch (err) {
      this.db.prepare('ROLLBACK').run();
      throw err;
    }
  }
}

// Factory initialization
let dbInstance: DBClient;

export function getDB(): DBClient {
  if (dbInstance) return dbInstance;

  if (env.DATABASE_URL && env.DATABASE_URL.startsWith('postgres') && !env.DATABASE_URL.includes('your_supabase_db_password')) {
    try {
      console.log('[DB] Connecting to PostgreSQL/Supabase database...');
      dbInstance = new PostgresDB(env.DATABASE_URL);
      return dbInstance;
    } catch (err) {
      console.warn('[DB] PostgreSQL connection failed, falling back to SQLite:', err);
    }
  }

  if (env.DATABASE_URL && env.DATABASE_URL.includes('your_supabase_db_password')) {
    console.log('[DB] DATABASE_URL contains placeholder credentials. Falling back to local SQLite database.');
  }

  console.log(`[DB] Using local SQLite database at: ${env.SQLITE_DB_PATH}`);
  dbInstance = new SQLiteDB(env.SQLITE_DB_PATH);
  return dbInstance;
}

export { uuidv4 };
