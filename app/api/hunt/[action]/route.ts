import { huntOrigin, huntPlayer, privateHeaders } from "@/lib/supabase/server";
import { loadSeasonContent } from "@/lib/hunt-story";

// Only the opening puzzle is available before sign-in.
export async function GET(_request: Request, { params }: { params: Promise<{ action: string }> }) {
  if ((await params).action !== "memory") return new Response(null, { status: 404, headers: privateHeaders });
  const opening = await loadSeasonContent("opening");
  if (!opening) return new Response(null, { status: 503, headers: privateHeaders });
  const { ping, output, packets, instructions } = opening;
  return Response.json({ ping, output, packets, instructions }, { headers: privateHeaders });
}

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== "hint" && action !== "submit") return new Response(null, { status: 404 });
  if (request.headers.get("origin") !== huntOrigin) {
    return new Response(null, { status: 403, headers: privateHeaders });
  }

  const player = await huntPlayer();
  if (player instanceof Response) return player;
  if (!player) return new Response(null, { status: 401, headers: privateHeaders });

  let flag = null;
  if (action === "submit") {
    const body = await request.json().catch(() => null);
    if (typeof body?.flag !== "string" || !/^BIKASH\{[A-Za-z0-9_-]{1,120}\}$/.test(body.flag)) {
      return Response.json({ status: "invalid" }, { status: 400, headers: privateHeaders });
    }
    flag = body.flag;
  }

  const { data, error } = await player.supabase.rpc("hunt_action", { action, flag });
  if (error) return new Response(null, { status: 503, headers: privateHeaders });
  return Response.json(data, { status: data.status === "limited" ? 429 : 200, headers: privateHeaders });
}
