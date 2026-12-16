// Database access layer.
// - No DATABASE_URL  -> embedded PostgreSQL (PGlite) stored in ./.data (zero setup, local only)
// - DATABASE_URL set -> real PostgreSQL (Supabase) through `pg`
import { SCHEMA_SQL } from "./schema";
import { MIGRATIONS_SQL } from "./migrations";
import { seedDatabase } from "./seed";

type Row = Record<string, any>;
interface Driver {
  query<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  exec(sql: string): Promise<void>;
}

const g = globalThis as unknown as { __murshidDb?: Promise<Driver> };

async function createDriver(): Promise<Driver> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({
      connectionString: url,
      max: 3, // serverless: many instances share one pooler
      keepAlive: true,
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 20_000,
      statement_timeout: 20_000, // a stuck query must never hold the request open
      query_timeout: 20_000,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false },
    });
    pool.on("error", (e) => console.error("[db] idle client error:", e.message));
    return {
      async query(sql, params = []) {
        const r = await pool.query(sql, params as any[]);
        return r.rows as any;
      },
      async exec(sql) {
        await pool.query(sql);
      },
    };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { pg_trgm } = await import("@electric-sql/pglite/contrib/pg_trgm");
  const path = await import("node:path");
  // On Vercel without DATABASE_URL we fall back to /tmp (ephemeral, demo only)
  const dir = process.env.PGLITE_DIR || (process.env.VERCEL ? "/tmp/pglite" : path.join(process.cwd(), ".data", "pglite"));
  const fs = await import("node:fs");
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  const db = await PGlite.create(dir, { extensions: { pg_trgm } });
  return {
    async query(sql, params = []) {
      const r = await db.query(sql, params as any[]);
      return r.rows as any;
    },
    async exec(sql) {
      await db.exec(sql);
    },
  };
}

async function init(): Promise<Driver> {
  const d = await createDriver();
  const pooled = !!process.env.DATABASE_URL; // Supabase transaction pooler: never take a session lock we might not release

  const [{ exists }] = await d.query<{ exists: string | null }>("select to_regclass('public.users')::text as exists");
  if (!exists) {
    // Every statement is CREATE ... IF NOT EXISTS, so concurrent boots are harmless.
    await d.exec(SCHEMA_SQL);
  }
  try {
    await d.exec(MIGRATIONS_SQL);
  } catch (e) {
    console.error("[db] migrations:", (e as Error).message);
  }

  const [{ n }] = await d.query<{ n: number }>("select count(*)::int as n from users");
  if (n === 0) {
    // Seeding is the only step that must not run twice. Try to take the lock; if
    // another instance holds it, wait briefly and re-check instead of blocking forever.
    let got = true;
    if (pooled) {
      const [{ ok }] = await d.query<{ ok: boolean }>("select pg_try_advisory_lock(727272) as ok");
      got = !!ok;
    }
    try {
      if (got) {
        const [{ n2 }] = await d.query<{ n2: number }>("select count(*)::int as n2 from users");
        if (n2 === 0) await seedDatabase(d);
      } else {
        for (let i = 0; i < 20; i++) {
          await new Promise((r) => setTimeout(r, 500));
          const [{ n3 }] = await d.query<{ n3: number }>("select count(*)::int as n3 from users");
          if (n3 > 0) break;
        }
      }
    } finally {
      if (pooled && got) await d.query("select pg_advisory_unlock(727272)").catch(() => {});
    }
  }
  return d;
}

export function getDb(): Promise<Driver> {
  if (!g.__murshidDb) {
    g.__murshidDb = init().catch((e) => {
      g.__murshidDb = undefined;
      throw e;
    });
  }
  return g.__murshidDb;
}

export async function q<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  const d = await getDb();
  return d.query<T>(sql, params);
}

export async function one<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await q<T>(sql, params);
  return rows[0] ?? null;
}

export type { Driver };
