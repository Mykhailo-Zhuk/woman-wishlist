import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

export type AppDatabase = BetterSQLite3Database<typeof schema>;

function ensureSchema(sqlite: Database.Database) {
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      partner_name TEXT,
      occasion_note TEXT,
      edit_token TEXT NOT NULL UNIQUE,
      share_token TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gifts (
      id TEXT PRIMARY KEY,
      wishlist_id TEXT NOT NULL REFERENCES wishlists(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'product',
      category TEXT NOT NULL DEFAULT 'Інше',
      price INTEGER,
      currency TEXT NOT NULL DEFAULT 'UAH',
      url TEXT,
      image_url TEXT,
      priority TEXT NOT NULL DEFAULT 'normal',
      note TEXT,
      status TEXT NOT NULL DEFAULT 'available',
      reserved_by_note TEXT,
      gifted_at INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_gifts_wishlist_id ON gifts(wishlist_id);
  `);

  const columns = sqlite
    .prepare("PRAGMA table_info(wishlists)")
    .all() as Array<{ name: string }>;
  if (!columns.some((col) => col.name === "user_id")) {
    sqlite.exec(
      "ALTER TABLE wishlists ADD COLUMN user_id TEXT REFERENCES users(id) ON DELETE SET NULL;"
    );
  }
  sqlite.exec(
    "CREATE INDEX IF NOT EXISTS idx_wishlists_user_id ON wishlists(user_id);"
  );
}

export function createDatabase(dbPath?: string): {
  db: AppDatabase;
  sqlite: Database.Database;
} {
  const defaultPath = process.env.VERCEL
    ? "/tmp/wishlist.db"
    : path.join(process.cwd(), "data", "wishlist.db");
  const targetPath = dbPath ?? process.env.DATABASE_PATH ?? defaultPath;

  if (targetPath !== ":memory:") {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const sqlite = new Database(targetPath);
  ensureSchema(sqlite);
  const db = drizzle(sqlite, { schema });

  return { db, sqlite };
}

const globalForDb = globalThis as unknown as {
  __wishlistDb?: AppDatabase;
};

export function getDb(): AppDatabase {
  if (!globalForDb.__wishlistDb) {
    const { db } = createDatabase();
    globalForDb.__wishlistDb = db;
  }
  return globalForDb.__wishlistDb;
}
