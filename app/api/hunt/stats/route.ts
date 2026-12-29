import { playCampaign } from "@/lib/ctf/engine";
import { statistics } from "@/lib/ctf/reports";
import { huntPlayer, privateHeaders } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const player = await huntPlayer();
  if (player instanceof Response) return player;
  if (!player) return new Response(null, { status: 401, headers: privateHeaders });
  const seasonId = Number(new URL(request.url).searchParams.get("seasonId") ?? 1);
  try {
    const access = await playCampaign(player.user, seasonId, { type: "access" });
    if (access.status !== "eligible") {
      return new Response(null, { status: access.status === "invalid" ? 400 : 403, headers: privateHeaders });
    }
    return Response.json(await statistics(seasonId, player.user.id), { headers: privateHeaders });
  } catch {
    return new Response(null, { status: 503, headers: privateHeaders });
  }
}
