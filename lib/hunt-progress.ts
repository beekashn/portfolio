import "server-only";
import { huntPlayer, privateHeaders } from "./supabase/server";
import { loadSeasonContent, loadStory } from "./hunt-story";
import type { Progress } from "./hunt-terminal";

export async function loadHuntProgress(start = false, readOnly = false): Promise<Progress | Response | null> {
  const player = await huntPlayer(readOnly);
  if (!player || player instanceof Response) return player;
  const chapters = await loadStory();
  if (!chapters) return new Response(null, { status: 503, headers: privateHeaders });

  const { supabase, user } = player;
  const [profile, challenges, clock] = await Promise.all([
    // Read the player's row even on pre-skin schemas. Only the fields below leave the server.
    supabase.from("profiles").select().eq("id", user.id).single(),
    supabase.from("challenges").select("id,title,difficulty,points,solves(solved_at)")
      .eq("active", true).eq("solves.user_id", user.id).order("id"),
    start ? supabase.rpc("start_hunt") : null,
  ]);
  // A timing issue must not block the hunt. Statistics fall back to recorded activity.
  if (clock?.error) console.error("Could not start hunt timer", clock.error.code);
  if (!profile.data || !challenges.data) {
    return new Response(null, { status: 503, headers: privateHeaders });
  }
  const missions = challenges.data.map(({ solves, ...mission }) => ({
    ...mission,
    solved: solves.length > 0,
    memory: solves.length ? chapters[mission.id]?.memory : undefined,
  }));
  const current = missions.find(mission => !mission.solved);
  const solved = missions.filter(mission => mission.solved);
  // Require every story chapter, even if a challenge has been deactivated.
  const times = new Map<number, number>();
  for (const { id, solves } of challenges.data) {
    if (solves.length) times.set(id, Date.parse(solves[0].solved_at));
  }
  const lastSolve = Math.max(...Object.keys(chapters).map(id => times.get(Number(id)) ?? NaN));
  const briefing = current && chapters[current.id]?.briefing;
  return {
    username: profile.data.username,
    listed: profile.data.leaderboard_opt_in,
    golden: Number.isFinite(lastSolve) && profile.data.golden_ping === true,
    briefing: briefing && {
      text: briefing.text, action: briefing.action, data: briefing.data, traces: briefing.traces,
    },
    missions,
    completed: solved.length,
    completedAt: Number.isFinite(lastSolve) ? new Date(lastSolve).toISOString() : undefined,
    xp: solved.reduce((sum, mission) => sum + mission.points, 0),
  };
}

export async function loadVault(readOnly = false) {
  const progress = await loadHuntProgress(false, readOnly);
  if (progress instanceof Response) return progress;
  if (!progress?.completedAt) {
    return new Response(null, { status: progress ? 403 : 401, headers: privateHeaders });
  }
  const [chapters, vault] = await Promise.all([loadStory(), loadSeasonContent("vault")]);
  if (!chapters || !vault) return new Response(null, { status: 503, headers: privateHeaders });

  return {
    username: progress.username,
    golden: progress.golden,
    completedAt: progress.completedAt,
    xp: progress.xp,
    greeting: vault.greeting,
    letter: vault.letter,
    memories: progress.missions.filter(mission => mission.memory)
      .map(({ id, title, memory, points }) => ({ id, title, memory, points, reply: chapters[id].reply })),
  };
}
