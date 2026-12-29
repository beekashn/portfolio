import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>) {
  // Kysely creates ctf for its migration history before running this file.
  await sql`revoke all on schema ctf from public, anon, authenticated`.execute(db);

  await db.schema.createTable("ctf.players")
    .addColumn("id", "uuid", c => c.primaryKey().references("auth.users.id").onDelete("cascade"))
    .addColumn("username", "text", c => c.notNull())
    .addColumn("avatar_url", "text")
    .addColumn("equipped_skin", "text", c => c.notNull().defaultTo("classic"))
    .addColumn("event_listed", "boolean", c => c.notNull().defaultTo(false))
    .addColumn("created_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .execute();

  await db.schema.createTable("ctf.answers")
    .addColumn("key", "text", c => c.primaryKey())
    .addColumn("verifier", "bytea", c => c.notNull().check(sql`octet_length(verifier) > 0`))
    .addColumn("updated_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .execute();
  await sql`alter table ctf.answers enable row level security`.execute(db);
  await sql`revoke all on ctf.answers from public, anon, authenticated, service_role`.execute(db);

  await db.schema.createTable("ctf.seasons")
    .addColumn("id", "smallint", c => c.primaryKey())
    .addColumn("slug", "text", c => c.notNull().unique())
    .addColumn("title", "text", c => c.notNull())
    .addColumn("position", "smallint", c => c.notNull().unique().check(sql`position > 0`))
    .addColumn("requires_season_id", "smallint", c => c.references("ctf.seasons.id"))
    .addColumn("entry_answer_key", "text", c => c.unique().references("ctf.answers.key"))
    .addColumn("published_at", "timestamptz")
    .addCheckConstraint("different_prerequisite", sql`requires_season_id <> id`)
    .execute();

  await db.schema.createTable("ctf.missions")
    .addColumn("season_id", "smallint", c => c.notNull().references("ctf.seasons.id"))
    .addColumn("mission_no", "smallint", c => c.notNull().check(sql`mission_no > 0`))
    .addColumn("content_key", "text", c => c.notNull().unique())
    .addColumn("title", "text", c => c.notNull())
    .addColumn("difficulty", "text", c => c.notNull())
    .addColumn("xp", "integer", c => c.notNull().check(sql`xp > 0`))
    .addColumn("answer_key", "text", c => c.notNull().unique().references("ctf.answers.key"))
    .addColumn("echo_answer_key", "text", c => c.unique().references("ctf.answers.key"))
    .addPrimaryKeyConstraint("missions_pkey", ["season_id", "mission_no"])
    .addCheckConstraint("distinct_echo", sql`answer_key <> echo_answer_key`)
    .execute();
}

export async function down(db: Kysely<unknown>) {
  await db.schema.dropTable("ctf.missions").execute();
  await db.schema.dropTable("ctf.seasons").execute();
  await db.schema.dropTable("ctf.answers").execute();
  await db.schema.dropTable("ctf.players").execute();
}
