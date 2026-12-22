import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * The database.
 *
 * With DATABASE_URL set (Supabase, Neon or any Postgres), it connects there.
 * Without it, it runs an embedded Postgres (PGlite) stored in .data/pglite, so the site works locally
 * with no account or keys. Both use the same tables and the same migrations in /drizzle.
 */
async function open(): Promise<Db> {
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const db = drizzle(postgres(url, { max: 5, prepare: false }), { schema });
    await migrate(db, { migrationsFolder });
    return db;
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  mkdirSync(dir, { recursive: true });
  const db = drizzle(new PGlite(dir), { schema });
  await migrate(db, { migrationsFolder });
  return db;
}

// One connection per server process, kept across hot reloads in development.
const g = globalThis as unknown as { __thuringerDb?: Promise<Db> };

/** The database, opened and migrated on first use. */
export function db(): Promise<Db> {
  g.__thuringerDb ??= open().catch((err) => {
    g.__thuringerDb = undefined;
    throw err;
  });
  return g.__thuringerDb;
}

export { schema };
