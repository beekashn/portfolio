import { defineConfig } from "kysely-ctl";
import { postgresDialect } from "./db/dialect";

export default defineConfig({
  dialect: () => postgresDialect("DATABASE_URL"),
  migrations: {
    migrationFolder: "db/migrations",
    migrationTableSchema: "ctf",
  },
});
