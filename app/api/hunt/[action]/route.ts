import { huntOrigin, huntPlayer, privateHeaders } from "@/lib/supabase/server";
import { loadSeasonContent } from "@/lib/hunt-story";
import { isGameId } from "@/lib/ctf/attempt";
import { playCampaign, type CampaignAction } from "@/lib/ctf/engine";
import { playerProfile } from "@/lib/ctf/reports";
import { endings } from "@/lib/ctf/endings";

type Context = { params: Promise<{ action: string }> };

// Only the opening puzzle is available before sign-in.
export async function GET(_request: Request, { params }: Context) {
  const { action } = await params;
  if (action === "profile") {
    const player = await huntPlayer();
    if (player instanceof Response) return player;
    if (!player) return new Response(null, { status: 401, headers: privateHeaders });
    try {
      const access = await playCampaign(player.user, 2, { type: "access" });
      const profile = await playerProfile(player.user.id, access.status === "eligible");
      if (!profile?.seasons?.length) return new Response(null, { status: 403, headers: privateHeaders });
      return Response.json(profile, { headers: privateHeaders });
    } catch {
      return new Response(null, { status: 503, headers: privateHeaders });
    }
  }
  if (action !== "memory") return new Response(null, { status: 404, headers: privateHeaders });
  const opening = await loadSeasonContent("opening");
  if (!opening) return new Response(null, { status: 503, headers: privateHeaders });
  const { ping, output, packets, instructions } = opening;
  return Response.json({ ping, output, packets, instructions }, { headers: privateHeaders });
}

// Build each command explicitly so the client cannot override the action or player.
function command(type: string, body: Record<string, unknown>): CampaignAction | null {
  const { runId, mission, depth, requestId, answer, value } = body;
  switch (type) {
    case "voice": return value === "apart" || value === "sync" ? { type, value } : null;
    case "route": return value === "home" || value === "trace" ? { type, value } : null;
    case "confirm": {
      const ending = endings.find(e => e.id === value);
      return ending ? { type, value: ending.id } : null;
    }
    case "endings": case "keyboard": case "original":
    case "status": case "start": case "replay": case "listen": case "receiver": case "receiverHint":
      return { type };
    case "archive":
      return isGameId(runId) ? { type, runId } : null;
    case "hint": case "submit": case "echo":
      if (!isGameId(runId) || typeof mission !== "number" || !Number.isInteger(mission) || mission < 1) return null;
      if (type === "hint") {
        if (depth !== undefined && depth !== 1 && depth !== 2 && depth !== 3) return null;
        return { type, runId, mission, depth };
      }
      return isGameId(requestId) && typeof answer === "string" ? { type, runId, mission, requestId, answer } : null;
    case "entry":
      return isGameId(requestId) && typeof answer === "string" ? { type, requestId, answer } : null;
    default:
      return null;
  }
}

export async function POST(request: Request, { params }: Context) {
  if (request.headers.get("origin") !== huntOrigin) {
    return new Response(null, { status: 403, headers: privateHeaders });
  }
  const player = await huntPlayer();
  if (player instanceof Response) return player;
  if (!player) return new Response(null, { status: 401, headers: privateHeaders });

  const { action } = await params;
  const body = await request.json().catch(() => null);
  const input = body && typeof body === "object" && !Array.isArray(body) ? command(action, body) : null;
  if (!input) return Response.json({ status: "invalid" }, { status: 400, headers: privateHeaders });
  try {
    const data = await playCampaign(player.user, body.seasonId ?? 1, input);
    const status = data.status === "limited" ? 429 : data.status === "stale" ? 409
      : data.status === "unauthorized" ? 401 : data.status === "locked" ? 403
      : data.status === "invalid" ? 400 : 200;
    return Response.json(data, { status, headers: privateHeaders });
  } catch {
    return new Response(null, { status: 503, headers: privateHeaders });
  }
}
