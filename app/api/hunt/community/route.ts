import { isGameId } from "@/lib/ctf/attempt";
import { readBeacon, updateBeacon, type BeaconAction } from "@/lib/ctf/community";
import { huntOrigin, huntPlayer, privateHeaders } from "@/lib/supabase/server";

const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: privateHeaders });

export async function GET(request: Request) {
  const player = await huntPlayer();
  if (player instanceof Response) return player;
  const params = new URL(request.url).searchParams;
  try {
    return reply(await readBeacon(player?.user.id, Number(params.get("week")), Number(params.get("hint"))));
  } catch {
    return reply(null, 503);
  }
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== huntOrigin) return reply(null, 403);
  const player = await huntPlayer();
  if (player instanceof Response) return player;
  if (!player) return reply(null, 401);
  const body = await request.json().catch(() => null);
  let action: BeaconAction;
  if (typeof body?.listed === "boolean") action = { listed: body.listed };
  else if (Number.isInteger(body?.week) && body.week > 0 && body.week <= 4 &&
      typeof body.practice === "boolean" && typeof body.answer === "string" && isGameId(body.requestId)) {
    action = { week: body.week, practice: body.practice, answer: body.answer, requestId: body.requestId };
  } else return reply(null, 400);
  try {
    const status = await updateBeacon(player.user, action);
    return reply({ status }, status === "unauthorized" ? 401 : status === "limited" ? 429 : 200);
  } catch {
    return reply(null, 503);
  }
}
