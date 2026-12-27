import { huntPlayer, privateHeaders } from "@/lib/supabase/server";

export async function GET() {
  const player = await huntPlayer();
  if (player instanceof Response) return player;
  if (!player) return new Response(null, { status: 401, headers: privateHeaders });

  const { data, error } = await player.supabase.rpc("hunt_statistics");
  if (error || !data) return new Response(null, { status: 503, headers: privateHeaders });
  return Response.json(data, { headers: privateHeaders });
}
