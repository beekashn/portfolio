import "server-only";
import { sql, type Selectable } from "kysely";
import type { Database } from "../../db/types";
import type { GameTransaction } from "./attempt";

type Run = Selectable<Database["runs"]>;

export async function runMissions(tx: GameTransaction, run: Run) {
  const rows = await tx.selectFrom("missions as m")
    .leftJoin("solves as s", join => join.onRef("s.season_id", "=", "m.season_id")
      .onRef("s.mission_no", "=", "m.mission_no").on("s.run_id", "=", run.id))
    .selectAll("m").select("s.solved_at").where("m.season_id", "=", run.season_id)
    .orderBy("m.mission_no").execute();
  if (!rows.length) throw new Error("Published season has no missions");
  return rows;
}

export async function runProgress(
  tx: GameTransaction, run: Run, unlocks: Set<string>,
) {
  const rows = await runMissions(tx, run);
  const current = rows.find(m => !m.solved_at);
  const visible = rows.filter(m => m.solved_at || m === current);
  const content = await tx.selectFrom("mission_content").selectAll()
    .where("content_key", "in", visible.map(m => m.content_key)).execute();
  const byKey = new Map(content.map(c => [c.content_key, c.payload]));
  const missions = rows.map(m => {
    const number = m.mission_no;
    if (!m.solved_at && m !== current) return { number, locked: true } as const;
    const item = byKey.get(m.content_key);
    if (!item) throw new Error("Missing mission content");
    const meta = { number, title: m.title, difficulty: m.difficulty, xp: m.xp };
    if (m.solved_at) {
      return {
        ...meta, solved: true, memory: item.memory,
        ...("echo" in item && {
          echo: item.echo, details: item.details, recovered: !!m.echo_answer_key && unlocks.has(m.echo_answer_key),
          log: item.log, files: item.files,
        }),
      } as const;
    }
    if ("briefing" in item) {
      const { text, action, data, traces } = item.briefing;
      return { ...meta, solved: false, briefing: { text, action, data, traces } } as const;
    }
    const { task, log, format, files } = item;
    return { ...meta, solved: false, task, log, format, files } as const;
  });

  const { payload } = await tx.selectFrom("season_content").select("payload")
    .where("season_id", "=", run.season_id).executeTakeFirstOrThrow();
  const score = await tx.selectFrom("runs as r").innerJoin("solves as s", "s.run_id", "r.id")
    .innerJoin("missions as m", join => join.onRef("m.season_id", "=", "s.season_id")
      .onRef("m.mission_no", "=", "s.mission_no"))
    .where("r.player_id", "=", run.player_id).where("r.is_replay", "=", false)
    .select([
      sql<number>`coalesce(sum(m.xp), 0)::int`.as("total"),
      sql<number>`coalesce(sum(m.xp) filter (where r.season_id = ${run.season_id}), 0)::int`.as("season"),
    ]).executeTakeFirstOrThrow();
  const clock = await tx.selectFrom("runs").where("id", "=", run.id)
    .select(sql<number>`floor(extract(epoch from
      (coalesce(completed_at, archived_at, clock_timestamp()) - started_at)))::int`.as("seconds"))
    .executeTakeFirstOrThrow();
  return {
    status: "progress", seasonId: run.season_id, runId: run.id, replay: run.is_replay,
    completedAt: run.completed_at, seconds: clock.seconds, xp: score.season, totalXp: score.total,
    recordings: "recordings" in payload ? payload.recordings : undefined,
    solved: rows.filter(m => m.solved_at).length, missions,
  } as const;
}
