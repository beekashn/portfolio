import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>) {
  await sql`grant select, insert on ctf.player_achievements to ctf_runtime`.execute(db);
}

export async function down(db: Kysely<unknown>) {
  await sql`revoke select, insert on ctf.player_achievements from ctf_runtime`.execute(db);
}
