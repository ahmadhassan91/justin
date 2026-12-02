import { AsyncLocalStorage } from "node:async_hooks";
import { getDatabase } from "@netlify/database";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

type Parameter = string | number | null;
type Statement = {
  run(...args: Parameter[]): { changes: number | bigint };
  get(...args: Parameter[]): Record<string, unknown> | undefined;
  all(...args: Parameter[]): Record<string, unknown>[];
};
type Database = { exec(sql: string): void; prepare(sql: string): Statement };

let connection: Database | undefined;
function database() {
  if (connection) return connection;
  const file = process.env.MORTGAGE_POS_DB
    ? resolve(process.env.MORTGAGE_POS_DB)
    : join(/* turbopackIgnore: true */ process.cwd(), ".pos-data", "workspace.sqlite");
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const sqlite = process.getBuiltinModule("node:sqlite") as { DatabaseSync: new (path: string) => Database } | undefined;
  if (!sqlite) throw new Error("The mortgage POS requires Node.js 22.13 or newer.");

  const db = new sqlite.DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS pos_records (
      collection TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL,
      PRIMARY KEY (collection, id)
    );`);
  connection = db;
  return db;
}

type Collection = "referrals" | "invitations" | "staff" | "accounts" | "settings";
type Records = Partial<Record<Collection, [id: string, payload: unknown][]>>;
type WorkspaceRow = { records: Records };
const hostedWorkspace = new AsyncLocalStorage<{ records: Records; dirty: boolean }>();
let hostedDatabase: ReturnType<typeof getDatabase> | undefined;

function hostedPool(connectionString: string) {
  if (!hostedDatabase) {
    hostedDatabase = getDatabase({ connectionString });
    hostedDatabase.pool.on("error", (error: Error) => console.error("POS database connection failed", error.name));
  }
  return hostedDatabase.pool;
}

export async function withPosStorage<T>(method: "read" | "write", action: () => T): Promise<T> {
  const connectionString = process.env.NETLIFY_DB_URL;
  if (!connectionString) {
    if (process.env.NETLIFY === "true" || process.env.AWS_LAMBDA_FUNCTION_NAME) {
      throw new Error("Netlify Database is unavailable for the POS.");
    }
    return action();
  }

  const pool = hostedPool(connectionString);
  if (method === "read") {
    const { rows } = await pool.query<WorkspaceRow>("SELECT records FROM pos_workspace WHERE id = true");
    if (!rows[0]) throw new Error("The POS workspace migration has not been applied.");
    return hostedWorkspace.run({ records: rows[0].records, dirty: false }, action);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query<WorkspaceRow>("SELECT records FROM pos_workspace WHERE id = true FOR UPDATE");
    if (!rows[0]) throw new Error("The POS workspace migration has not been applied.");
    const state = { records: rows[0].records, dirty: false };
    const result = hostedWorkspace.run(state, action);
    if (state.dirty) {
      await client.query("UPDATE pos_workspace SET records = $1::jsonb WHERE id = true", [JSON.stringify(state.records)]);
    }
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export const store = {
  get<T>(collection: Collection, id: string): T | undefined {
    const hosted = hostedWorkspace.getStore();
    if (hosted) return structuredClone(hosted.records[collection]?.find(([key]) => id === key)?.[1]) as T | undefined;
    const item = database().prepare("SELECT payload FROM pos_records WHERE collection = ? AND id = ?").get(collection, id);
    return item ? JSON.parse(String(item.payload)) : undefined;
  },
  all<T>(collection: Collection): T[] {
    const hosted = hostedWorkspace.getStore();
    if (hosted) return structuredClone((hosted.records[collection] ?? []).map(([, payload]) => payload)) as T[];
    return database().prepare("SELECT payload FROM pos_records WHERE collection = ? ORDER BY rowid DESC")
      .all(collection).map((item) => JSON.parse(String(item.payload)));
  },
  put<T>(collection: Collection, id: string, payload: T) {
    const hosted = hostedWorkspace.getStore();
    if (hosted) {
      const records = hosted.records[collection] ??= [];
      const stored = records.find(([key]) => id === key);
      if (stored) stored[1] = structuredClone(payload);
      else records.unshift([id, structuredClone(payload)]);
      hosted.dirty = true;
      return;
    }
    database().prepare(`INSERT INTO pos_records (collection, id, payload) VALUES (?, ?, ?)
      ON CONFLICT (collection, id) DO UPDATE SET payload = excluded.payload`).run(collection, id, JSON.stringify(payload));
  },
  transaction<T>(action: () => T): T {
    if (hostedWorkspace.getStore()) return action();
    const db = database();
    db.exec("BEGIN IMMEDIATE");
    try {
      const value = action();
      db.exec("COMMIT");
      return value;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  },
};
