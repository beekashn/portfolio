import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>) {
  await sql`grant select, insert on ctf.player_choices, ctf.player_endings to ctf_runtime`.execute(db);
  await sql`grant update (value, updated_at) on ctf.player_choices to ctf_runtime`.execute(db);
}

export async function down(db: Kysely<unknown>) {
  await sql`revoke update (value, updated_at) on ctf.player_choices from ctf_runtime`.execute(db);
  await sql`revoke select, insert on ctf.player_choices, ctf.player_endings from ctf_runtime`.execute(db);
}
