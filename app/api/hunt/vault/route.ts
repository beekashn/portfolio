import { loadVault } from "@/lib/hunt-progress";
import { huntOrigin, huntPlayer, privateHeaders } from "@/lib/supabase/server";

export async function GET() {
  const vault = await loadVault();
  if (vault instanceof Response) return vault;
  return Response.json(vault, { headers: privateHeaders });
}

export async function PATCH(request: Request) {
  if (request.headers.get("origin") !== huntOrigin) {
    return new Response(null, { status: 403, headers: privateHeaders });
  }
  const body = await request.json().catch(() => null);
  if (typeof body?.golden !== "boolean") return new Response(null, { status: 400, headers: privateHeaders });
  const player = await huntPlayer();
  if (player instanceof Response) return player;
  if (!player) return new Response(null, { status: 401, headers: privateHeaders });

  // RLS checks all eight solves atomically with the update.
  const { data, error } = await player.supabase.from("profiles")
    .update({ golden_ping: body.golden }).eq("id", player.user.id)
    .select("golden_ping").single();
  if (error || !data) {
    return new Response(null, { status: error?.code === "42501" ? 403 : 503, headers: privateHeaders });
  }
  return Response.json({ golden: data.golden_ping }, { headers: privateHeaders });
}
