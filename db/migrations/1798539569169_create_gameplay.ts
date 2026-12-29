import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>) {
  await db.schema.createTable("ctf.runs")
    .addColumn("id", "uuid", c => c.primaryKey().defaultTo(sql`gen_random_uuid()`))
    .addColumn("player_id", "uuid", c => c.notNull().references("ctf.players.id").onDelete("cascade"))
    .addColumn("season_id", "smallint", c => c.notNull().references("ctf.seasons.id"))
    .addColumn("is_replay", "boolean", c => c.notNull().defaultTo(false))
    .addColumn("started_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .addColumn("completed_at", "timestamptz")
    .addColumn("archived_at", "timestamptz")
    .addUniqueConstraint("run_season", ["id", "season_id"])
    .addUniqueConstraint("run_owner", ["id", "player_id"])
    .addCheckConstraint("completion_time", sql`completed_at >= started_at`)
    .addCheckConstraint("replay_archive", sql`
      archived_at is null or (is_replay and archived_at >= coalesce(completed_at, started_at))
    `)
    .execute();
  await sql`create unique index one_original_run on ctf.runs (player_id, season_id)
    where not is_replay`.execute(db);
  await sql`create unique index one_open_run on ctf.runs (player_id, season_id)
    where completed_at is null and archived_at is null`.execute(db);

  await db.schema.createTable("ctf.attempts")
    .addColumn("request_id", "uuid", c => c.primaryKey())
    .addColumn("player_id", "uuid", c => c.notNull().references("ctf.players.id").onDelete("cascade"))
    .addColumn("run_id", "uuid")
    .addColumn("answer_key", "text", c => c.notNull().references("ctf.answers.key"))
    .addColumn("kind", "text", c => c.notNull())
    .addColumn("correct", "boolean", c => c.notNull())
    .addColumn("submitted_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .addForeignKeyConstraint("attempt_owner", ["run_id", "player_id"], "ctf.runs", ["id", "player_id"],
      fk => fk.onDelete("cascade"))
    .addCheckConstraint("attempt_scope", sql`
      (run_id is not null and kind in ('mission', 'echo')) or
      (run_id is null and kind in ('entry', 'event', 'practice'))
    `)
    .execute();
  await sql`create index recent_attempts on ctf.attempts (player_id, submitted_at desc)`.execute(db);
  await sql`create index run_attempts on ctf.attempts (run_id, answer_key)`.execute(db);

  // Archive access still permits echo attempts after the run ends.
  await sql`
    create function ctf.check_open_run() returns trigger language plpgsql set search_path = '' as $$
    begin
      perform 1 from ctf.runs where id = new.run_id and player_id = new.player_id
        and completed_at is null and archived_at is null for update;
      if not found then
        raise exception 'Mission requires an open run' using errcode = '23514';
      end if;
      return new;
    end;
    $$
  `.execute(db);
  await sql`create trigger require_open_run before insert on ctf.attempts
    for each row when (new.kind = 'mission') execute function ctf.check_open_run()`.execute(db);

  await db.schema.createTable("ctf.solves")
    .addColumn("run_id", "uuid", c => c.notNull())
    .addColumn("season_id", "smallint", c => c.notNull())
    .addColumn("mission_no", "smallint", c => c.notNull())
    .addColumn("request_id", "uuid", c => c.notNull().unique().references("ctf.attempts.request_id"))
    .addColumn("solved_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint("solves_pkey", ["run_id", "mission_no"])
    .addForeignKeyConstraint("solve_season", ["run_id", "season_id"], "ctf.runs", ["id", "season_id"],
      fk => fk.onDelete("cascade"))
    .addForeignKeyConstraint("solved_mission", ["season_id", "mission_no"], "ctf.missions", ["season_id", "mission_no"])
    .execute();
  await sql`create index mission_solves on ctf.solves (season_id, mission_no)`.execute(db);
  await sql`
    create function ctf.check_solve() returns trigger language plpgsql set search_path = '' as $$
    begin
      perform 1 from ctf.attempts a join ctf.missions m on m.answer_key = a.answer_key
      where a.request_id = new.request_id and a.run_id = new.run_id and a.kind = 'mission'
        and a.correct and m.season_id = new.season_id and m.mission_no = new.mission_no;
      if not found then
        raise exception 'Solve requires a matching successful attempt' using errcode = '23514';
      end if;
      return new;
    end;
    $$
  `.execute(db);
  await sql`create trigger require_solved_attempt before insert or update on ctf.solves
    for each row execute function ctf.check_solve()`.execute(db);

  await db.schema.createTable("ctf.hints")
    .addColumn("run_id", "uuid", c => c.notNull())
    .addColumn("season_id", "smallint", c => c.notNull())
    .addColumn("mission_no", "smallint", c => c.notNull())
    .addColumn("depth", "smallint", c => c.notNull().check(sql`depth between 1 and 3`))
    .addColumn("first_requested_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .addColumn("last_requested_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint("hints_pkey", ["run_id", "mission_no"])
    .addForeignKeyConstraint("hint_season", ["run_id", "season_id"], "ctf.runs", ["id", "season_id"],
      fk => fk.onDelete("cascade"))
    .addForeignKeyConstraint("hinted_mission", ["season_id", "mission_no"], "ctf.missions", ["season_id", "mission_no"])
    .addCheckConstraint("hint_times", sql`last_requested_at >= first_requested_at`)
    .execute();

  await db.schema.createTable("ctf.season_listings")
    .addColumn("player_id", "uuid", c => c.notNull().references("ctf.players.id").onDelete("cascade"))
    .addColumn("season_id", "smallint", c => c.notNull().references("ctf.seasons.id"))
    .addColumn("joined_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint("season_listings_pkey", ["player_id", "season_id"])
    .execute();
  await sql`create index season_players on ctf.season_listings (season_id, player_id)`.execute(db);
}

export async function down(db: Kysely<unknown>) {
  await db.schema.dropTable("ctf.season_listings").execute();
  await db.schema.dropTable("ctf.hints").execute();
  await db.schema.dropTable("ctf.solves").execute();
  await sql`drop function ctf.check_solve()`.execute(db);
  await db.schema.dropTable("ctf.attempts").execute();
  await sql`drop function ctf.check_open_run()`.execute(db);
  await db.schema.dropTable("ctf.runs").execute();
}
