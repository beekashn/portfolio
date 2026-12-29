import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>) {
  await db.schema.createTable("ctf.events")
    .addColumn("id", "integer", c => c.primaryKey())
    .addColumn("slug", "text", c => c.notNull().unique())
    .addColumn("title", "text", c => c.notNull())
    .addColumn("target", "integer", c => c.notNull().check(sql`target > 0`))
    .addColumn("paused", "boolean", c => c.notNull().defaultTo(false))
    .addColumn("unlocked_at", "timestamptz")
    .execute();

  await db.schema.createTable("ctf.event_weeks")
    .addColumn("event_id", "integer", c => c.notNull().references("ctf.events.id"))
    .addColumn("week_no", "smallint", c => c.notNull().check(sql`week_no > 0`))
    .addColumn("opens_at", "timestamptz", c => c.notNull())
    .addColumn("closes_at", "timestamptz", c => c.notNull())
    .addColumn("content_key", "text", c => c.notNull().unique())
    .addColumn("answer_key", "text", c => c.notNull().unique().references("ctf.answers.key"))
    .addPrimaryKeyConstraint("event_weeks_pkey", ["event_id", "week_no"])
    .addCheckConstraint("positive_window", sql`opens_at < closes_at`)
    .execute();
  // A single-ID range lets GiST isolate events without installing btree_gist.
  await sql`
    alter table ctf.event_weeks add constraint non_overlapping_weeks exclude using gist (
      int8range(event_id, event_id, '[]') with &&,
      tstzrange(opens_at, closes_at, '[)') with &&
    )
  `.execute(db);

  await db.schema.createTable("ctf.event_contributions")
    .addColumn("event_id", "integer", c => c.notNull())
    .addColumn("week_no", "smallint", c => c.notNull())
    .addColumn("player_id", "uuid", c => c.notNull().references("ctf.players.id").onDelete("cascade"))
    .addColumn("request_id", "uuid", c => c.notNull().unique().references("ctf.attempts.request_id"))
    .addColumn("credited_at", "timestamptz", c => c.notNull().defaultTo(sql`now()`))
    .addPrimaryKeyConstraint("event_contributions_pkey", ["event_id", "week_no", "player_id"])
    .addForeignKeyConstraint("credited_week", ["event_id", "week_no"], "ctf.event_weeks", ["event_id", "week_no"])
    .execute();
  await sql`create index event_players on ctf.event_contributions (event_id, player_id)`.execute(db);

  await sql`
    create function ctf.check_contribution() returns trigger language plpgsql set search_path = '' as $$
    begin
      perform 1 from ctf.attempts a
      join ctf.event_weeks w on w.answer_key = a.answer_key
      join ctf.events e on e.id = w.event_id
      where a.request_id = new.request_id and a.player_id = new.player_id
        and a.kind = 'event' and a.correct and not e.paused
        and w.event_id = new.event_id and w.week_no = new.week_no
        and a.submitted_at >= w.opens_at and a.submitted_at < w.closes_at
        and new.credited_at >= a.submitted_at and new.credited_at < w.closes_at
      for update of e;
      if not found then
        raise exception 'Contribution requires a successful live event attempt' using errcode = '23514';
      end if;
      return new;
    end;
    $$
  `.execute(db);
  await sql`create trigger require_event_attempt before insert or update on ctf.event_contributions
    for each row execute function ctf.check_contribution()`.execute(db);
}

export async function down(db: Kysely<unknown>) {
  await db.schema.dropTable("ctf.event_contributions").execute();
  await sql`drop function ctf.check_contribution()`.execute(db);
  await db.schema.dropTable("ctf.event_weeks").execute();
  await db.schema.dropTable("ctf.events").execute();
}
