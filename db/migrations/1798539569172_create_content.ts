import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>) {
  await db.schema.createTable("ctf.season_content")
    .addColumn("season_id", "smallint", c => c.primaryKey().references("ctf.seasons.id"))
    .addColumn("payload", "jsonb", c => c.notNull().check(sql`jsonb_typeof(payload) = 'object'`))
    .execute();

  await db.schema.createTable("ctf.mission_content")
    .addColumn("content_key", "text", c => c.primaryKey().references("ctf.missions.content_key"))
    .addColumn("payload", "jsonb", c => c.notNull().check(sql`jsonb_typeof(payload) = 'object'`))
    .execute();

  await sql`revoke all on ctf.season_content, ctf.mission_content
    from public, anon, authenticated, service_role`.execute(db);
  await sql`alter table ctf.season_content enable row level security`.execute(db);
  await sql`alter table ctf.mission_content enable row level security`.execute(db);

  // Only a role with explicit SELECT grants can use these policies.
  await sql`create policy published_seasons on ctf.season_content for select using (
    exists (select 1 from ctf.seasons s
      where s.id = season_content.season_id and s.published_at <= now())
  )`.execute(db);
  await sql`create policy published_missions on ctf.mission_content for select using (
    exists (select 1 from ctf.missions m join ctf.seasons s on s.id = m.season_id
      where m.content_key = mission_content.content_key and s.published_at <= now())
  )`.execute(db);
}

export async function down(db: Kysely<unknown>) {
  await db.schema.dropTable("ctf.mission_content").execute();
  await db.schema.dropTable("ctf.season_content").execute();
}
