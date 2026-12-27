import { huntPlayer, privateHeaders } from "@/lib/supabase/server";
import { chapters } from "@/lib/hunt-story";

export async function GET() {
  const player = await huntPlayer();
  if (player instanceof Response) return player;
  if (!player) return Response.json({ username: null }, { headers: privateHeaders });

  const { supabase, user } = player;
  const [profile, challenges] = await Promise.all([
    supabase.from("profiles").select("username,leaderboard_opt_in").eq("id", user.id).single(),
    supabase.from("challenges").select("id,title,difficulty,points,solves(challenge_id)")
      .eq("active", true).eq("solves.user_id", user.id).order("id"),
  ]);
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
  return Response.json({
    username: profile.data.username,
    listed: profile.data.leaderboard_opt_in,
    briefing: current ? chapters[current.id]?.briefing : undefined,
    missions,
    completed: solved.length,
    xp: solved.reduce((sum, mission) => sum + mission.points, 0),
  }, { headers: privateHeaders });
}
