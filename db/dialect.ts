import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PostgresDialect } from "kysely";
import { Pool } from "pg";

export function postgresDialect(variable: "DATABASE_URL" | "APP_DATABASE_URL") {
  return new PostgresDialect({
    pool: async () => {
      const connectionString = process.env[variable];
      if (!connectionString || !URL.canParse(connectionString)) {
        throw new Error(`Set ${variable} to a PostgreSQL connection URL.`);
      }
      const url = new URL(connectionString);
      if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || url.hash) {
        throw new Error(`Invalid ${variable}. URL-encode the database password.`);
      }
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      // pg lets URL options override the TLS configuration.
      if ([...url.searchParams.keys()].some(key => key.startsWith("ssl"))) {
        throw new Error(`Remove SSL query parameters from ${variable}. TLS is configured in db/dialect.ts.`);
      }
      const ca = url.hostname.endsWith(".supabase.co")
        ? readFileSync(resolve(process.cwd(), "db/supabase-ca.crt"), "utf8")
        : undefined;
      return new Pool({
        connectionString,
        ssl: local ? false : { ca, rejectUnauthorized: true },
        connectionTimeoutMillis: 10_000,
        max: variable === "DATABASE_URL" ? 1 : 4,
      });
    },
  });
}
