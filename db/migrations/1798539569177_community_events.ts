import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>) {
  await sql`alter table ctf.events add column story jsonb`.execute(db);
  await sql`alter table ctf.event_weeks add column puzzle jsonb`.execute(db);
  await sql`grant select on ctf.events, ctf.event_weeks, ctf.event_contributions to ctf_runtime`.execute(db);
  await sql`grant insert on ctf.event_contributions to ctf_runtime`.execute(db);
  await sql`grant update (unlocked_at) on ctf.events to ctf_runtime`.execute(db);
  await sql`grant update (event_listed) on ctf.players to ctf_runtime`.execute(db);
}

export async function down(db: Kysely<unknown>) {
  await sql`revoke update (event_listed) on ctf.players from ctf_runtime`.execute(db);
  await sql`revoke update (unlocked_at) on ctf.events from ctf_runtime`.execute(db);
  await sql`revoke insert on ctf.event_contributions from ctf_runtime`.execute(db);
  await sql`revoke select on ctf.events, ctf.event_weeks, ctf.event_contributions from ctf_runtime`.execute(db);
  await sql`alter table ctf.event_weeks drop column puzzle`.execute(db);
  await sql`alter table ctf.events drop column story`.execute(db);
}
