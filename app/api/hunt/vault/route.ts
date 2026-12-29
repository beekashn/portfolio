import { loadVault } from "@/lib/hunt-progress";
import { db } from "@/db/client";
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

  try {
    const updated = await db.updateTable("players")
      .set({ equipped_skin: body.golden ? "golden" : "classic" })
      .where("id", "=", player.user.id)
      .where(eb => eb.exists(eb.selectFrom("player_unlocks").select("unlock_key")
        .whereRef("player_id", "=", "players.id").where("unlock_key", "=", "skin.golden")))
      .returning("equipped_skin").executeTakeFirst();
    if (!updated) return new Response(null, { status: 403, headers: privateHeaders });
    return Response.json({ golden: updated.equipped_skin === "golden" }, { headers: privateHeaders });
  } catch {
    return new Response(null, { status: 503, headers: privateHeaders });
  }
}
