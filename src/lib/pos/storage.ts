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
export const store = {
  get<T>(collection: Collection, id: string): T | undefined {
    const item = database().prepare("SELECT payload FROM pos_records WHERE collection = ? AND id = ?").get(collection, id);
    return item ? JSON.parse(String(item.payload)) : undefined;
  },
  all<T>(collection: Collection): T[] {
    return database().prepare("SELECT payload FROM pos_records WHERE collection = ? ORDER BY rowid DESC")
      .all(collection).map((item) => JSON.parse(String(item.payload)));
  },
  put<T>(collection: Collection, id: string, payload: T) {
    database().prepare(`INSERT INTO pos_records (collection, id, payload) VALUES (?, ?, ?)
      ON CONFLICT (collection, id) DO UPDATE SET payload = excluded.payload`).run(collection, id, JSON.stringify(payload));
  },
  transaction<T>(action: () => T): T {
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
