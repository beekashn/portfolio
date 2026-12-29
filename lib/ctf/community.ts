import "server-only";
import { sql } from "kysely";
import type { User } from "@supabase/supabase-js";
import { db } from "@/db/client";
import { recordAttempt, type Submission } from "./attempt";
import { lockPlayer } from "./engine";

const slug = "phewa-beacon";
const clock = sql<Date>`clock_timestamp()`.as("now");

export async function readBeacon(playerId: string | undefined, archive: number, hintWeek: number) {
  return db.transaction().setIsolationLevel("repeatable read").execute(async tx => {
    const event = await tx.selectFrom("events").selectAll().select(clock).where("slug", "=", slug).executeTakeFirst();
    if (!event?.story) return null;
    const { id, title, target, paused, now, story } = event;
    const weeks = await tx.selectFrom("event_weeks").selectAll().where("event_id", "=", id).orderBy("opens_at").execute();
    const live = weeks.find(w => w.opens_at <= now && now < w.closes_at);
    const next = live?.closes_at ?? weeks.find(w => w.opens_at > now)?.opens_at;
    const closed = weeks.length > 0 && !next;
    const selected = closed ? weeks.find(w => w.week_no === archive) : live;
    const puzzle = playerId && !paused && selected?.puzzle ? {
      week: selected.week_no, title: selected.puzzle.title, task: selected.puzzle.task,
      evidence: selected.puzzle.evidence, hint: selected.week_no === hintWeek ? selected.puzzle.hint : null,
    } : null;

    const contributions = tx.selectFrom("event_contributions").where("event_id", "=", id);
    const { count, people } = await contributions.select([
      sql<number>`count(*)::int`.as("count"),
      sql<number>`count(distinct player_id)::int`.as("people"),
    ]).executeTakeFirstOrThrow();
    const mine = playerId ? await contributions.select("week_no").where("player_id", "=", playerId).execute() : [];
    const player = playerId ? await tx.selectFrom("players").select("event_listed")
      .where("id", "=", playerId).executeTakeFirst() : null;
    const board = await contributions.innerJoin("players as p", "p.id", "event_contributions.player_id")
      .where("p.event_listed", "=", true).groupBy(["p.id", "p.username"])
      .select(["p.username", sql<number>`count(*)::int`.as("weeks"),
        sql<number>`rank() over (order by count(*) desc)::int`.as("rank")])
      .orderBy("rank").orderBy("p.username").execute();
    const unlocked = !!event.unlocked_at;
    const stage = unlocked ? 4 : Math.min(3, Math.floor(count * 4 / target));
    return {
      title, paused, closed, unlocked, target, count, people, board, stage, puzzle,
      now: now.getTime(), next: next?.getTime() ?? null, live: live?.puzzle ? live.week_no : null,
      archive: closed && !paused ? weeks.filter(w => w.puzzle).map(w => w.week_no) : [],
      listed: !!player?.event_listed, credits: mine.map(m => m.week_no),
      signal: story.signals[stage - 1] ?? null,
      epilogue: unlocked ? story.success : closed ? story.incomplete : null,
    };
  });
}

export type Beacon = NonNullable<Awaited<ReturnType<typeof readBeacon>>>;
export type BeaconAction = { listed: boolean } | (Submission & { week: number; practice: boolean });

export async function updateBeacon(user: User, action: BeaconAction) {
  return db.transaction().execute(async tx => {
    if (!await lockPlayer(tx, user)) return "unauthorized";
    if ("listed" in action) {
      await tx.updateTable("players").set({ event_listed: action.listed }).where("id", "=", user.id).execute();
      return "saved";
    }
    // Acquire the shared event lock before checking server time or counting credits.
    const event = await tx.selectFrom("events").selectAll().where("slug", "=", slug).forUpdate().executeTakeFirst();
    if (!event?.story || event.paused) return "stale";
    const weeks = await tx.selectFrom("event_weeks").selectAll().select(clock)
      .where("event_id", "=", event.id).orderBy("closes_at").execute();
    const week = weeks.find(w => w.week_no === action.week);
    if (!week?.puzzle) return "stale";
    const practice = week.now >= weeks[weeks.length - 1].closes_at;
    if (practice !== action.practice || week.now < week.opens_at || (!practice && week.now >= week.closes_at)) return "stale";
    const credits = tx.selectFrom("event_contributions").where("event_id", "=", event.id);
    if (!practice && await credits.select("week_no").where("player_id", "=", user.id)
      .where("week_no", "=", week.week_no).executeTakeFirst()) return "already";
    const attempt = await recordAttempt(tx, action, {
      kind: practice ? "practice" : "event", playerId: user.id, key: week.answer_key, runId: null, active: true,
    });
    if (attempt.status !== "correct" || practice) return attempt.status;

    // The trigger checks both timestamps. A solve spanning the boundary earns no credit.
    const credit = await tx.insertInto("event_contributions")
      .columns(["event_id", "week_no", "player_id", "request_id", "credited_at"])
      .expression(tx.selectFrom("event_weeks").select([
        "event_id", "week_no", sql<string>`${user.id}::uuid`.as("player_id"),
        sql<string>`${action.requestId}::uuid`.as("request_id"), sql<Date>`statement_timestamp()`.as("credited_at"),
      ]).where("event_id", "=", event.id).where("week_no", "=", week.week_no)
        .where("closes_at", ">", sql<Date>`statement_timestamp()`))
      .returning("credited_at").executeTakeFirst();
    if (!credit) return "stale";
    await tx.insertInto("player_unlocks").values({ player_id: user.id, unlock_key: "patch.beacon" })
      .onConflict(oc => oc.doNothing()).execute();
    const { count } = await credits.select(sql<number>`count(*)::int`.as("count")).executeTakeFirstOrThrow();
    if (!event.unlocked_at && count >= event.target) {
      await tx.updateTable("events").set({ unlocked_at: credit.credited_at }).where("id", "=", event.id).execute();
      await tx.insertInto("player_unlocks").columns(["player_id", "unlock_key"])
        .expression(credits.select(["player_id", sql<string>`'skin.beacon'`.as("unlock_key")]).distinct())
        .onConflict(oc => oc.doNothing()).execute();
    } else if (event.unlocked_at) {
      await tx.insertInto("player_unlocks").values({ player_id: user.id, unlock_key: "skin.beacon" })
        .onConflict(oc => oc.doNothing()).execute();
    }
    return "credited";
  });
}
