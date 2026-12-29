import { sql } from "kysely";
import { db } from "@/db/client";
import { playCampaign } from "@/lib/ctf/engine";
import { leaderboard } from "@/lib/ctf/reports";
import { huntOrigin, huntPlayer, privateHeaders } from "@/lib/supabase/server";

function error(status: number) {
  return new Response(null, { status, headers: privateHeaders });
}

export async function GET(request: Request) {
  const search = new URL(request.url).searchParams;
  const page = search.get("page") ?? "1";
  const season = search.get("seasonId") ?? "1";
  if (!/^[1-9]\d{0,8}$/.test(page) || !/^[1-9]\d{0,4}$/.test(season) || Number(season) > 32767) {
    return error(400);
  }
  const seasonId = Number(season);
  const player = await huntPlayer();
  if (player instanceof Response) return player;
  try {
    if (player) {
      const access = await playCampaign(player.user, seasonId, { type: "access" });
      if (access.status !== "eligible") return error(403);
    } else {
      const available = await db.selectFrom("seasons").select("id").where("id", "=", seasonId)
        .where("published_at", "<=", sql<Date>`now()`).where("requires_season_id", "is", null)
        .where("entry_answer_key", "is", null).executeTakeFirst();
      if (!available) return error(403);
    }
    const board = await leaderboard(seasonId, player?.user.id ?? null, Number(page));
    return Response.json(board, { headers: privateHeaders });
  } catch {
    return error(503);
  }
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== huntOrigin) return error(403);
  const player = await huntPlayer();
  if (player instanceof Response) return player;
  if (!player) return error(401);

  const body = await request.json().catch(() => null);
  const seasonId = body?.seasonId ?? 1;
  if (typeof body?.listed !== "boolean" || !Number.isInteger(seasonId) || seasonId < 1 || seasonId > 32767) {
    return error(400);
  }
  try {
    if (body.listed) {
      const result = await playCampaign(player.user, seasonId, { type: "join" });
      if (result.status !== "eligible") return error(403);
    } else {
      // A player can withdraw consent even after the season closes.
      await db.deleteFrom("season_listings").where("player_id", "=", player.user.id)
        .where("season_id", "=", seasonId).execute();
    }
    return Response.json({ listed: body.listed }, { headers: privateHeaders });
  } catch {
    return error(503);
  }
}
