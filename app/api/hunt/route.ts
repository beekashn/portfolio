import { huntOrigin, huntPlayer, privateHeaders } from "@/lib/supabase/server";
import { chapters } from "@/lib/hunt-story";

export async function GET() {
  return progress(false);
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== huntOrigin) {
    return new Response(null, { status: 403, headers: privateHeaders });
  }
  return progress(true);
}

async function progress(start: boolean) {
  const player = await huntPlayer();
  if (player instanceof Response) return player;
  if (!player) return Response.json({ username: null }, { headers: privateHeaders });

  const { supabase, user } = player;
  const [profile, challenges, clock] = await Promise.all([
    supabase.from("profiles").select("username,leaderboard_opt_in").eq("id", user.id).single(),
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
  return Response.json({
    username: profile.data.username,
    listed: profile.data.leaderboard_opt_in,
    briefing: current ? chapters[current.id]?.briefing : undefined,
    missions,
    completed: solved.length,
    completedAt: Number.isFinite(lastSolve) ? new Date(lastSolve).toISOString() : undefined,
    xp: solved.reduce((sum, mission) => sum + mission.points, 0),
  }, { headers: privateHeaders });
}
