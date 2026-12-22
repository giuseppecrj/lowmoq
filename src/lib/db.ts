import { env as cloudflareEnv } from "cloudflare:workers";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

type D1Database = {
  prepare(query: string): {
    bind(...values: unknown[]): {
      all<T>(): Promise<{ results?: T[] }>;
      run(): Promise<unknown>;
    };
  };
};

const HOUR_TABLES = new Set(["shop_submissions", "shop_claims", "dispatch_subscribers", "partner_inquiries"]);

function loadD1(): D1Database | null {
  try {
    const db = (cloudflareEnv as { DB?: D1Database } | undefined)?.DB;
    if (db && typeof db.prepare === "function") return db;
  } catch {
    return null;
  }
  return null;
}

function d1Statement(text: string, params: unknown[]): { text: string; params: unknown[] } {
  if (!text.includes("$")) return { text, params };
  const ordered: unknown[] = [];
  const next = text.replace(/\$(\d+)/g, (_match, index: string) => {
    ordered.push(params[Number(index) - 1] ?? null);
    return "?";
  });
  return { text: next, params: ordered };
}

async function queryD1<T>(db: D1Database, text: string, params: unknown[]): Promise<T[]> {
  const statement = d1Statement(text, params);
  const prepared = db.prepare(statement.text).bind(...statement.params);
  if (/^\s*(select|with)\b/i.test(statement.text) || /\breturning\b/i.test(statement.text)) {
    const result = await prepared.all<T>();
    return result.results ?? [];
  }
  await prepared.run();
  return [];
}

export async function countInLastHour(table: string, ipHash: string): Promise<number> {
  if (!HOUR_TABLES.has(table)) throw new Error("Unknown rate-limit table");
  const d1 = loadD1();
  const text = d1
    ? `select count(*) as n from ${table} where ip_hash = ? and created_at > datetime('now', '-1 hour')`
    : `select count(*)::int as n from ${table} where ip_hash = $1 and created_at > now() - interval '1 hour'`;
  const rows = await sql<{ n: number | string }>(text, [ipHash]);
  return Number(rows[0]?.n ?? 0);
}
// The platform sets CURSOR_APP_ID wherever the app is published, and nowhere else.
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
// On globalThis, not in module variables: dev servers such as Next.js load this
// module more than once and reload it on edits, and each copy must share one database.
type PgPool = {
  query(text: string, params: unknown[]): Promise<{ rows: unknown[] }>;
};

const cache = globalThis as unknown as {
  dbPool?: PgPool;
  dbLocal?: ReturnType<typeof startLocal>;
};

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const d1 = loadD1();
  if (d1) return queryD1<T>(d1, text, params);
  if (databaseUrl !== "") {
    if (!cache.dbPool) {
      const { default: pg } = await import("pg");
      cache.dbPool = new pg.Pool({ connectionString: databaseUrl, max: 5 });
    }
    return (await cache.dbPool.query(text, params)).rows as T[];
  }
  // A build on the host can briefly run without DATABASE_URL, and the platform builds
  // it again, so only the published server refuses.
  const building =
    process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
  if (published && !building) {
    throw new Error("DATABASE_URL is not set: declare the database in cursor-app.json and publish again");
  }
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  return (await (await cache.dbLocal).query<T>(text, params)).rows;
}

export async function closeLocalDb(): Promise<void> {
  const pending = cache.dbLocal;
  cache.dbLocal = undefined;
  if (!pending) return;
  const db = await pending.catch(() => null);
  await db?.close();
}

async function startLocal() {
  const { readdir, readFile } = await import("node:fs/promises");
  const { PGlite } = await import("@electric-sql/pglite");
  // Two processes writing one PGlite folder corrupt it, and production builds run
  // several workers, so production builds and servers get a fresh in-memory database.
  const memory = process.env.NODE_ENV === "production" || process.env.LOWMOQ_PGLITE === "memory";
  const db = new PGlite(memory ? undefined : ".pglite");
  try {
    await db.exec("create table if not exists schema_migrations (name text primary key)");
    const done = new Set(
      (await db.query<{ name: string }>("select name from schema_migrations")).rows.map((r) => r.name),
    );
    const files = (await readdir("migrations").catch(() => [])).filter((f) => f.endsWith(".sql")).sort();
    for (const file of files.filter((f) => !done.has(f))) {
      const migration = await readFile(`migrations/${file}`, "utf8");
      await db.transaction(async (tx) => {
        await tx.exec(migration);
        await tx.query("insert into schema_migrations (name) values ($1)", [file]);
      });
    }
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}
