import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>) {
  // Provision the server login separately so credentials never enter the migration.
  await sql`create role ctf_runtime nologin`.execute(db);
  await sql`grant usage on schema ctf to ctf_runtime`.execute(db);
  await sql`grant select on ctf.seasons, ctf.missions, ctf.season_content, ctf.mission_content
    to ctf_runtime`.execute(db);
  await sql`grant select, insert on ctf.players, ctf.runs, ctf.attempts, ctf.solves,
    ctf.hints, ctf.player_unlocks, ctf.season_listings to ctf_runtime`.execute(db);
  await sql`grant update (username, avatar_url, equipped_skin) on ctf.players to ctf_runtime`.execute(db);
  await sql`grant update (completed_at, archived_at) on ctf.runs to ctf_runtime`.execute(db);
  await sql`grant update (depth, last_requested_at) on ctf.hints to ctf_runtime`.execute(db);
  await sql`grant delete on ctf.season_listings to ctf_runtime`.execute(db);
  await sql`grant execute on function ctf.verify_answer(text, bytea) to ctf_runtime`.execute(db);
}

export async function down(db: Kysely<unknown>) {
  await sql`revoke execute on function ctf.verify_answer(text, bytea) from ctf_runtime`.execute(db);
  await sql`revoke all on ctf.seasons, ctf.missions, ctf.season_content, ctf.mission_content,
    ctf.players, ctf.runs, ctf.attempts, ctf.solves, ctf.hints, ctf.player_unlocks,
    ctf.season_listings from ctf_runtime`.execute(db);
  await sql`revoke usage on schema ctf from ctf_runtime`.execute(db);
  await sql`drop role ctf_runtime`.execute(db);
}
