import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type AppDatabase = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __wishlistPgClient?: ReturnType<typeof postgres>;
  __wishlistDb?: AppDatabase;
};

export function getDb(): AppDatabase {
  if (globalForDb.__wishlistDb) {
    return globalForDb.__wishlistDb;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add your Supabase PostgreSQL connection string to .env.local or Vercel Environment Variables."
    );
  }

  // prepare: false is required for Supabase Transaction Pooler (PgBouncer)
  const client = postgres(connectionString, { prepare: false });
  const db = drizzle(client, { schema });

  globalForDb.__wishlistPgClient = client;
  globalForDb.__wishlistDb = db;
  return db;
}
