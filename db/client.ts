import "server-only";
import { Kysely } from "kysely";
import { postgresDialect } from "./dialect";
import type { Database } from "./types";

// Web requests must never inherit the migration role.
export const db = new Kysely<Omit<Database, "answers">>({ dialect: postgresDialect("APP_DATABASE_URL") })
  .withSchema("ctf");
