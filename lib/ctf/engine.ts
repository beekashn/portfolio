import "server-only";
import { sql } from "kysely";
import type { User } from "@supabase/supabase-js";
import { db } from "../../db/client";
import { isGameId, recordAttempt, type GameTransaction, type Submission } from "./attempt";
import { runMissions, runProgress } from "./progress";
import { achievements, badges, signalBadges } from "../hunt-badges";
import { endings, ownedSkins, requirements, type EndingId } from "./endings";

type Mission = { runId: string; mission: number };
export type CampaignAction =
  | { type: "status" | "original" | "start" | "replay" | "listen" | "receiver" | "receiverHint" }
  | { type: "archive"; runId: string }
  | { type: "access" | "join" }
  | { type: "endings" }
  | { type: "keyboard" }
  | { type: "voice"; value: "apart" | "sync" }
  | { type: "route"; value: "home" | "trace" }
  | { type: "confirm"; value: EndingId }
  | ({ type: "hint"; depth?: 1 | 2 | 3 } & Mission)
  | ({ type: "entry" } & Submission)
  | ({ type: "submit" | "echo" } & Mission & Submission);

async function unlock(tx: GameTransaction, playerId: string, key: string) {
  await tx.insertInto("player_unlocks").values({ player_id: playerId, unlock_key: key })
    .onConflict(oc => oc.columns(["player_id", "unlock_key"]).doNothing()).execute();
}

async function award(tx: GameTransaction, playerId: string, keys: string[]) {
  if (!keys.length) return;
  const added = await tx.insertInto("player_achievements")
    .values(keys.map(achievement_key => ({ player_id: playerId, achievement_key })))
    .onConflict(oc => oc.columns(["player_id", "achievement_key"]).doNothing())
    .returning("achievement_key").execute();
  return achievements.filter(a => added.some(row => row.achievement_key === a.key)).map(a => a.name).join(" · ");
}

// Pass only the verified user returned by Supabase auth.getUser().
export async function lockPlayer(tx: GameTransaction, user: User) {
  const identity = user.identities?.find(i => i.provider === "github")?.identity_data;
  const username = identity?.user_name ?? identity?.preferred_username;
  if (user.app_metadata.provider !== "github" || typeof username !== "string" || !username) {
    return null;
  }
  // Serialize commands for this player without resetting their preferences.
  const profile = { username, avatar_url: typeof identity?.avatar_url === "string" ? identity.avatar_url : null };
  return tx.insertInto("players").values({ id: user.id, ...profile })
    .onConflict(oc => oc.column("id").doUpdateSet(profile))
    .returning(["username", "equipped_skin"]).executeTakeFirstOrThrow();
}

export async function playCampaign(user: User, seasonId: number, action: CampaignAction) {
  if (!Number.isInteger(seasonId) || seasonId < 1 || seasonId > 32767 ||
      ("runId" in action && !isGameId(action.runId))) return { status: "invalid" } as const;
  const playerId = user.id;
  return db.transaction().execute(async tx => {
    const player = await lockPlayer(tx, user);
    if (!player) return { status: "unauthorized" } as const;
    const { username } = player;

    const season = await tx.selectFrom("seasons").selectAll().where("id", "=", seasonId)
      .where("published_at", "<=", sql<Date>`now()`).executeTakeFirst();
    if (!season) return { status: "locked" } as const;
    if (season.requires_season_id !== null) {
      const completed = await tx.selectFrom("runs").select("id").where("player_id", "=", playerId)
        .where("season_id", "=", season.requires_season_id).where("is_replay", "=", false)
        .where("completed_at", "is not", null).executeTakeFirst();
      if (!completed) return { status: "locked" } as const;
    }

    const entry = season.entry_answer_key;
    const receiver = season.slug + ".receiver";
    const unlocks = new Set((await tx.selectFrom("player_unlocks").select("unlock_key")
      .where("player_id", "=", playerId).execute()).map(row => row.unlock_key));
    if (action.type === "entry") {
      if (!entry) return { status: "invalid" } as const;
      const result = await recordAttempt(tx, action, {
        kind: "entry", key: entry, playerId, runId: null, active: !unlocks.has(entry),
      });
      if (result.status === "correct" && !result.duplicate) await unlock(tx, playerId, entry);
      return result;
    }
    if (action.type === "receiver" || action.type === "receiverHint") {
      if (!entry) return { status: "invalid" } as const;
      const { payload } = await tx.selectFrom("season_content").select("payload")
        .where("season_id", "=", seasonId).executeTakeFirstOrThrow();
      if (!("receiver" in payload)) return { status: "invalid" } as const;
      const { task, log, hint } = payload.receiver;
      return action.type === "receiverHint" ? { status: "hint", hint } as const
        : { status: "receiver", task, log, recovered: unlocks.has(entry) } as const;
    }
    if (action.type === "listen") {
      if (!entry || !unlocks.has(entry)) return { status: "locked" } as const;
      await unlock(tx, playerId, receiver);
      const badge = season.slug === "ghost-signal" ? await award(tx, playerId, ["whisperer"]) : undefined;
      return { status: "unlocked", badge } as const;
    }
    if (entry && !unlocks.has(receiver)) return { status: "receiverRequired" } as const;
    if (action.type === "access" || action.type === "join") {
      if (action.type === "join") {
        await tx.insertInto("season_listings").values({ player_id: playerId, season_id: seasonId })
          .onConflict(oc => oc.columns(["player_id", "season_id"]).doNothing()).execute();
      }
      return { status: "eligible" } as const;
    }

    const runs = await tx.selectFrom("runs").selectAll().where("player_id", "=", playerId)
      .where("season_id", "=", seasonId)
      .where(eb => eb.or([eb("is_replay", "=", false), eb.and([
        eb("completed_at", "is", null), eb("archived_at", "is", null),
      ]), ...("runId" in action ? [eb("id", "=", action.runId)] : [])]))
      .forUpdate().execute();
    const original = runs.find(r => !r.is_replay);
    if (action.type === "keyboard") {
      const replay = await tx.selectFrom("runs").select("id").where("player_id", "=", playerId)
        .where("season_id", "=", seasonId).where("is_replay", "=", true)
        .where("completed_at", "is not", null).executeTakeFirst();
      if (!replay) return { status: "locked" } as const;
      return { status: "keyboard", badge: await award(tx, playerId, ["keyboard"]) } as const;
    }
    if (action.type === "voice" || action.type === "route" || action.type === "endings" || action.type === "confirm") {
      if (season.slug !== "ghost-signal" || !original) return { status: "locked" } as const;
      // Story decisions and echoes belong to the player, independent of any open replay.
      const rows = await runMissions(tx, original);
      const owner = { player_id: playerId, season_id: seasonId };
      if (action.type === "voice" || action.type === "route") {
        const threshold = action.type === "voice" ? 4 : 7;
        if (!rows.find(m => m.mission_no === threshold)?.solved_at) return { status: "locked" } as const;
        const value = action.value;
        await tx.insertInto("player_choices").values({ ...owner, choice_key: action.type, value })
          .onConflict(oc => oc.columns(["player_id", "season_id", "choice_key"])
            .doUpdateSet({ value, updated_at: sql<Date>`clock_timestamp()` })).execute();
        return { status: "choice", value, finished: !!original.completed_at } as const;
      }
      if (!original.completed_at || rows.some(m => !m.solved_at)) return { status: "locked" } as const;
      const choices = await tx.selectFrom("player_choices").select(["choice_key", "value"])
        .where("player_id", "=", playerId).where("season_id", "=", seasonId).execute();
      const voice = choices.find(c => c.choice_key === "voice")?.value ?? "";
      const route = choices.find(c => c.choice_key === "route")?.value ?? "";
      const echoes = rows.filter(m => m.echo_answer_key && unlocks.has(m.echo_answer_key)).map(m => m.mission_no);
      const saved = await tx.selectFrom("player_endings").select("ending_key")
        .where("player_id", "=", playerId).where("season_id", "=", seasonId).execute();
      const collected = new Set(saved.map(row => row.ending_key));
      const options = endings.map(({ id }) => ({
        id, saved: collected.has(id), missing: collected.has(id) ? [] : requirements(id, voice, route, echoes, rows.length),
      }));
      if (action.type === "endings") {
        return { status: "endings", voice, route, echoes, total: rows.length, options } as const;
      }
      const selected = options.find(item => item.id === action.value);
      if (!selected || selected.missing.length) return { status: "locked" } as const;
      const { payload } = await tx.selectFrom("season_content").select("payload")
        .where("season_id", "=", seasonId).executeTakeFirstOrThrow();
      if (!("finales" in payload) || !payload.finales[selected.id]) throw new Error("Missing finale");
      if (!selected.saved) {
        await tx.insertInto("player_endings").values({ ...owner, ending_key: selected.id }).execute();
        await unlock(tx, playerId, "skin." + selected.id);
        collected.add(selected.id);
      }
      const complete = echoes.length === rows.length && endings.every(e => collected.has(e.id));
      const badge = complete ? await award(tx, playerId, ["completionist"]) : undefined;
      return { status: "finale", id: selected.id, text: payload.finales[selected.id], saved: selected.saved, badge } as const;
    }
    const open = runs.find(r => !r.completed_at && !r.archived_at);
    let run = "runId" in action ? runs.find(r => r.id === action.runId)
      : action.type === "original" ? original : open ?? original;
    if (action.type === "archive") {
      if (!run?.is_replay || run !== open) return { status: "stale" } as const;
      await tx.updateTable("runs").set({ archived_at: sql<Date>`clock_timestamp()` })
        .where("id", "=", run.id).execute();
      return { status: "archived" } as const;
    }
    if (action.type === "replay" && !original?.completed_at) return { status: "locked" } as const;
    if ((action.type === "start" && !original) || (action.type === "replay" && !open)) {
      run = await tx.insertInto("runs").values({
        player_id: playerId, season_id: seasonId, is_replay: action.type === "replay",
        started_at: sql<Date>`clock_timestamp()`,
      }).returningAll().executeTakeFirstOrThrow();
    }
    if (!run && "runId" in action) return { status: "stale" } as const;
    if (!("mission" in action)) {
      const listing = await tx.selectFrom("season_listings").select("season_id")
        .where("player_id", "=", playerId).where("season_id", "=", seasonId).executeTakeFirst();
      const skins = ownedSkins(unlocks);
      const skin = skins.includes(player.equipped_skin) ? player.equipped_skin : "classic";
      const account = {
        username, listed: !!listing, golden: skin === "golden", skin, skins,
        originalCompletedAt: original?.completed_at ?? null,
      };
      if (!run) return { status: "ready", ...account } as const;
      const progress = await runProgress(tx, run, unlocks);
      return { ...progress, ...account };
    }
    if (!run) return { status: "stale" } as const;

    const rows = await runMissions(tx, run);
    const current = rows.find(m => !m.solved_at);
    const mission = rows.find(m => m.mission_no === action.mission);
    if (!mission) return { status: "stale" } as const;
    const target = { run_id: run.id, season_id: seasonId, mission_no: mission.mission_no };
    const active = run.id === open?.id && mission === current;
    if (!active && !mission.solved_at) return { status: "stale" } as const;
    const { payload } = await tx.selectFrom("mission_content").select("payload")
      .where("content_key", "=", mission.content_key).executeTakeFirstOrThrow();
    if (action.type === "hint") {
      if (!active) return { status: "stale" } as const;
      const depth = action.depth ?? 1;
      if (![1, 2, 3].includes(depth) || depth > payload.hints.length) return { status: "invalid" } as const;
      const saved = await tx.insertInto("hints").values({ ...target, depth })
        .onConflict(oc => oc.columns(["run_id", "mission_no"]).doUpdateSet({
          depth: sql<1 | 2 | 3>`greatest(hints.depth, excluded.depth)`,
          last_requested_at: sql<Date>`clock_timestamp()`,
        })).returning("depth").executeTakeFirstOrThrow();
      return { status: "hint", depth: saved.depth, hint: payload.hints[saved.depth - 1] } as const;
    }
    if (action.type === "echo") {
      const key = mission.echo_answer_key;
      if (!key || !mission.solved_at) return { status: "locked" } as const;
      const result = await recordAttempt(tx, action, {
        playerId, runId: run.id, kind: "echo", key, active: !unlocks.has(key),
      });
      if (result.status === "correct" && !result.duplicate) {
        await unlock(tx, playerId, key);
        unlocks.add(key);
        if (season.slug === "ghost-signal" && rows.every(row => row.echo_answer_key && unlocks.has(row.echo_answer_key))) {
          return { ...result, badge: await award(tx, playerId, ["echoes"]) };
        }
      }
      return result;
    }
    const result = await recordAttempt(tx, action, {
      playerId, runId: run.id, kind: "mission", key: mission.answer_key, active,
      format: "format" in payload ? payload.format : undefined,
    });
    if (result.status !== "correct") return result;
    const finished = mission === rows[rows.length - 1];
    let badge: string | undefined;
    if (!result.duplicate) {
      const solve = await tx.insertInto("solves").values({
        ...target, request_id: action.requestId, solved_at: sql<Date>`clock_timestamp()`,
      }).returning(sql<boolean>`extract(hour from solved_at at time zone 'Asia/Kathmandu') < 5`.as("night"))
        .executeTakeFirstOrThrow();
      const milestones = season.slug === "lost-ping" ? badges : season.slug === "ghost-signal" ? signalBadges : [];
      const keys = milestones.filter(item => item.at === mission.mission_no).map(item => item.key);
      if (solve.night) keys.push("night-owl");
      if (finished) {
        const finish = await tx.updateTable("runs").set({ completed_at: sql<Date>`clock_timestamp()` })
          .where("id", "=", run.id)
          .returning(sql<boolean>`completed_at - started_at <= interval '30 minutes'`.as("fast"))
          .executeTakeFirstOrThrow();
        if (finish.fast) keys.push("speedrunner");
        const hint = await tx.selectFrom("hints").select("run_id").where("run_id", "=", run.id).executeTakeFirst();
        if (!hint) keys.push("big-brain");
        if (season.slug === "lost-ping") await unlock(tx, playerId, "skin.golden");
      }
      badge = await award(tx, playerId, keys);
    }
    return {
      status: "solved", duplicate: result.duplicate, title: mission.title, badge,
      xp: run.is_replay || result.duplicate ? 0 : mission.xp, memory: payload.memory,
      finished,
    } as const;
  });
}
