import "server-only";
import { huntPlayer, privateHeaders } from "./supabase/server";
import { missions, seasons } from "./ctf/catalogue";
import { playCampaign } from "./ctf/engine";
import { loadSeasonContent, loadStory } from "./hunt-story";
import type { Progress } from "./hunt-terminal";

const lostPing = seasons[0].id;
const catalogue = missions.filter(m => m.season_id === lostPing);

// Keep the original terminal contract while both seasons use the same engine.
export async function loadHuntProgress(
  start = false, readOnly = false, original = false,
): Promise<Progress | Response | null> {
  const player = await huntPlayer(readOnly);
  if (!player || player instanceof Response) return player;
  try {
    const state = await playCampaign(player.user, lostPing, {
      type: original ? "original" : start ? "start" : "status",
    });
    if (state.status !== "progress" && state.status !== "ready") {
      return new Response(null, { status: state.status === "unauthorized" ? 401 : 403, headers: privateHeaders });
    }
    const run = state.status === "progress" ? state : null;
    const active = run?.missions.find(m => "briefing" in m);
    return {
      username: state.username, listed: state.listed, golden: state.golden,
      skin: state.skin, skins: state.skins, replay: !!run?.replay,
      runId: run?.runId, xp: run?.xp ?? 0, completed: run?.solved ?? 0,
      completedAt: state.originalCompletedAt?.toISOString(),
      briefing: active && "briefing" in active ? active.briefing : undefined,
      missions: catalogue.map(({ mission_no: id, title, difficulty, xp }) => {
        const item = run?.missions.find(m => m.number === id);
        const solved = !!item && "memory" in item;
        const locked = item ? "locked" in item : id !== 1;
        return {
          id, title: locked ? "Encrypted transmission" : title, difficulty, points: xp,
          solved, memory: solved ? item.memory : undefined,
        };
      }),
    };
  } catch {
    return new Response(null, { status: 503, headers: privateHeaders });
  }
}

export async function loadVault(readOnly = false) {
  const progress = await loadHuntProgress(false, readOnly, true);
  if (progress instanceof Response) return progress;
  if (!progress?.completedAt) {
    return new Response(null, { status: progress ? 403 : 401, headers: privateHeaders });
  }
  const [chapters, vault] = await Promise.all([loadStory(), loadSeasonContent("vault")]);
  if (!chapters || !vault) return new Response(null, { status: 503, headers: privateHeaders });

  return {
    username: progress.username,
    golden: progress.golden,
    skin: progress.skin, skins: progress.skins,
    completedAt: progress.completedAt,
    xp: progress.xp,
    greeting: vault.greeting,
    letter: vault.letter,
    memories: progress.missions.filter(mission => mission.memory)
      .map(({ id, title, memory, points }) => ({ id, title, memory, points, reply: chapters[id].reply })),
  };
}
