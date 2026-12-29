import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>) {
  await db.schema.createTable("ctf.player_choices")
    .addColumn("player_id", "uuid", c => c.notNull().references("ctf.players.id").onDelete("cascade"))
    .addColumn("season_id", "smallint", c => c.notNull().references("ctf.seasons.id"))
    .addColumn("choice_key", "text", c => c.notNull())
    .addColumn("value", "text", c => c.notNull())
    .addColumn("updated_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint("player_choices_pkey", ["player_id", "season_id", "choice_key"])
    .execute();

  await db.schema.createTable("ctf.player_unlocks")
    .addColumn("player_id", "uuid", c => c.notNull().references("ctf.players.id").onDelete("cascade"))
    .addColumn("unlock_key", "text", c => c.notNull())
    .addColumn("unlocked_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint("player_unlocks_pkey", ["player_id", "unlock_key"])
    .execute();

  await db.schema.createTable("ctf.player_endings")
    .addColumn("player_id", "uuid", c => c.notNull().references("ctf.players.id").onDelete("cascade"))
    .addColumn("season_id", "smallint", c => c.notNull().references("ctf.seasons.id"))
    .addColumn("ending_key", "text", c => c.notNull())
    .addColumn("unlocked_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint("player_endings_pkey", ["player_id", "season_id", "ending_key"])
    .execute();

  await db.schema.createTable("ctf.achievements")
    .addColumn("key", "text", c => c.primaryKey())
    .addColumn("title", "text", c => c.notNull())
    .addColumn("description", "text", c => c.notNull())
    .addColumn("icon_key", "text", c => c.notNull())
    .execute();

  await db.schema.createTable("ctf.player_achievements")
    .addColumn("player_id", "uuid", c => c.notNull().references("ctf.players.id").onDelete("cascade"))
    .addColumn("achievement_key", "text", c => c.notNull().references("ctf.achievements.key"))
    .addColumn("earned_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint("player_achievements_pkey", ["player_id", "achievement_key"])
    .execute();
}

export async function down(db: Kysely<unknown>) {
  await db.schema.dropTable("ctf.player_achievements").execute();
  await db.schema.dropTable("ctf.achievements").execute();
  await db.schema.dropTable("ctf.player_endings").execute();
  await db.schema.dropTable("ctf.player_unlocks").execute();
  await db.schema.dropTable("ctf.player_choices").execute();
}
