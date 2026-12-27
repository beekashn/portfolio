import { huntClient, huntOrigin, huntPlayer, privateHeaders } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const page = new URL(request.url).searchParams.get("page") ?? "1";
  if (!/^[1-9]\d{0,8}$/.test(page)) return new Response(null, { status: 400, headers: privateHeaders });

  const supabase = await huntClient();
  const { data, error } = await supabase.rpc("hunt_leaderboard", { page_number: Number(page) });
  if (error || !data) return new Response(null, { status: 503, headers: privateHeaders });
  return Response.json(data, { headers: privateHeaders });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== huntOrigin) {
    return new Response(null, { status: 403, headers: privateHeaders });
  }
  const player = await huntPlayer();
  if (player instanceof Response) return player;
  if (!player) return new Response(null, { status: 401, headers: privateHeaders });

  const body = await request.json().catch(() => null);
  if (typeof body?.listed !== "boolean") return new Response(null, { status: 400, headers: privateHeaders });

  const { data, error } = await player.supabase.from("profiles")
    .update({ leaderboard_opt_in: body.listed }).eq("id", player.user.id)
    .select("leaderboard_opt_in").single();
  if (error || !data) return new Response(null, { status: 503, headers: privateHeaders });
  return Response.json({ listed: data.leaderboard_opt_in }, { headers: privateHeaders });
}
