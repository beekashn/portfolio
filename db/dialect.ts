import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PostgresDialect } from "kysely";
import { Pool } from "pg";

type Connection = "DATABASE_URL" | "APP_DATABASE_URL";

export function databaseUrl(variable: Connection) {
  const connectionString = process.env[variable];
  if (!connectionString || !URL.canParse(connectionString)) {
    throw new Error(`Set ${variable} to a PostgreSQL connection URL.`);
  }
  const url = new URL(connectionString);
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || url.hash) {
    throw new Error(`Invalid ${variable}. URL-encode the database password.`);
  }
  // pg lets URL options override the TLS configuration.
  if ([...url.searchParams.keys()].some(key => key.startsWith("ssl"))) {
    throw new Error(`Remove SSL query parameters from ${variable}. TLS is configured in db/dialect.ts.`);
  }
  return url;
}

export function postgresDialect(variable: Connection) {
  return new PostgresDialect({
    pool: async () => {
      const url = databaseUrl(variable);
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      const ca = url.hostname.endsWith(".supabase.co") || url.hostname.endsWith(".pooler.supabase.com")
        ? readFileSync(resolve(process.cwd(), "db/supabase-ca.crt"), "utf8")
        : undefined;
      return new Pool({
        connectionString: url.href,
        ssl: local ? false : { ca, rejectUnauthorized: true },
        connectionTimeoutMillis: 10_000,
        max: variable === "DATABASE_URL" ? 1 : 4,
      });
    },
  });
}
