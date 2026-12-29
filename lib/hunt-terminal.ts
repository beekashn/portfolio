import { finishes, finishName, type EndingId } from "./ctf/endings";

export type MissionBrief = {
  season: string;
  number: number;
  title: string;
  difficulty: string;
  solved: number;
  total: number;
  xp: number;
  log?: string;
  files?: Record<string, string>;
  format?: string;
};

export type HuntReply = {
  output: string;
  scene?: EndingId;
  mission?: MissionBrief;
  incorrect?: boolean;
  finished?: boolean;
  nextTitle?: string;
  failed?: boolean;
  packets?: [string, string][];
  instructions?: string;
  actions?: string[];
  auth?: "login" | "logout";
  reward?: number;
  badge?: string;
  ping?: string;
  masked?: boolean;
};

export type Briefing = { text: string; action: string; data?: string; traces?: Record<string, string> };
type Mission = { id: number; title: string; difficulty: string; points: number; solved: boolean; memory?: string };
export type Progress = {
  username: string;
  runId?: string;
  listed: boolean;
  golden: boolean;
  skin: string;
  skins: string[];
  replay: boolean;
  xp: number;
  completed: number;
  completedAt?: string;
  missions: Mission[];
  briefing?: Briefing;
};

const signIn: HuntReply = {
  failed: true,
  output: "Operation Lost Ping\nHelp Ping recover his lost memories.",
  auth: "login",
};
const usage = "Type submit BIKASH{your_answer} using lowercase letters or digits.";
const complete = "All available missions solved.";

async function readOpening() {
  const response = await fetch("/api/hunt/memory");
  if (!response.ok) throw new Error("Opening transmission unavailable");
  return response.json() as Promise<Required<Pick<HuntReply, "ping" | "output" | "packets" | "instructions">>>;
}

export async function runHunt(
  command: string,
  flag: string,
  getProgress: (refresh?: boolean, start?: boolean) => Promise<Progress | null>,
  focusMode = false,
  snapshot?: Progress | null,
): Promise<HuntReply> {
  if (command === "equip" || command.startsWith("equip ")) {
    const player = await getProgress();
    if (!player) return signIn;
    const name = command.slice(6).trim();
    const skin = finishes.find(e => e.finish.toLowerCase() === name)?.id ?? name;
    if (!player.skins.includes(skin)) {
      return { failed: !!name, output: "Available finishes · " + player.skins.map(finishName).join(", "),
        actions: player.skins.map(id => "equip " + id) };
    }
    if (player.skin === skin) return { output: finishName(skin) + " Ping already equipped.", actions: ["equip", "profile"] };
    const response = await fetch("/api/hunt/vault", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ skin }),
    });
    if (response.status === 401) return signIn;
    if (!response.ok) return { failed: true, output: "Couldn’t equip that finish.", actions: ["equip"] };
    await getProgress(true);
    return { output: finishName(skin) + " Ping equipped.", actions: ["equip", "profile"] };
  }
  if (command === "keyboard confirm" || command === "replay" || command.startsWith("replay ")) {
    const player = snapshot ?? await getProgress();
    if (!player) return signIn;
    if (!player.completedAt) return { failed: true, output: "Complete Lost Ping first.", actions: ["hunt"] };
    const action = command === "keyboard confirm" ? "keyboard" : command === "replay start" && !player.replay
      ? "replay" : command === "replay archive" && player.replay ? "archive" : null;
    if (!action) return player.replay
      ? { output: "Archive the current replay and return to the original run?", actions: ["replay archive", "hunt"] }
      : { output: "Start a timed Lost Ping replay? Your original score and rewards stay saved. Play with the keyboard alone to earn Keyboard Warrior.", actions: ["replay start", "hunt"] };
    const response = await fetch("/api/hunt/" + action, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seasonId: 1, ...(action === "archive" && { runId: player.runId }) }),
    });
    if (response.status === 401) return signIn;
    if (!response.ok) return { failed: true, output: action === "keyboard" ? "Complete a replay first." : "Refresh your progress and try again.", actions: ["hunt"] };
    if (action === "keyboard") return { output: "Keyboard-only replay recorded · self-reported", badge: (await response.json()).badge, actions: ["profile"] };
    await getProgress(true);
    return { output: action === "archive" ? "Replay archived. Original score restored." : "Lost Ping replay started. The clock includes breaks.", actions: ["hunt", "missions"] };
  }
  if (command === ".classified") {
    const action = (await getProgress(false, true))?.briefing?.action;
    if (action?.startsWith("cat ")) return {
      output: "memory.log   " + action.slice(4),
      actions: [action, "hunt"],
    };
    return {
      output: "",
      ping: (await readOpening()).ping,
      actions: ["cat memory.log", "hunt"],
    };
  }
  if (command === "cat memory.log") {
    await getProgress(false, true).catch(() => null);
    const { output, packets, instructions } = await readOpening();
    return {
      output,
      packets,
      instructions: instructions + " " + usage,
      actions: ["submit", "hint", "hunt status"],
    };
  }
  if (command === "submit" && !flag) return { failed: true, output: usage };

  if (command === "hint" || command === "submit") {
    const player = snapshot?.runId ? snapshot : await getProgress(false, true);
    if (!player) return signIn;
    const mission = player.missions.find(m => !m.solved);
    if (!mission) return { failed: true, output: complete, actions: ["hunt status"] };
    const response = await fetch("/api/hunt/" + command, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        runId: player.runId, mission: mission.id,
        ...(command === "submit" && { answer: flag, requestId: crypto.randomUUID() }),
      }),
    });
    if (response.status === 401) return signIn;
    if (response.status === 409) {
      await getProgress(true);
      return { failed: true, output: "Your mission changed. Run hunt for the current clue.", actions: ["hunt"] };
    }
    if (response.status === 429) return { failed: true, output: "Five attempts in a minute. Wait a minute before trying again." };
    if (response.status === 400) return { failed: true, output: usage };
    if (!response.ok) throw new Error("Hunt unavailable");
    const result = await response.json();
    switch (result.status) {
      case "hint": return { failed: !result.hint, output: result.hint ?? "No hint available.", actions: ["submit"] };
      case "solved": {
        // The solve is committed even if the follow-up progress request fails.
        const player = await getProgress(true).catch(() => null);
        const solved = player?.missions.find(mission => mission.solved && mission.title === result.title);
        return {
          output: result.title ?? "Flag accepted",
          reward: result.xp,
          finished: result.finished,
          nextTitle: player?.missions.find(m => !m.solved)?.title,
          badge: result.badge,
          ping: solved?.memory ?? "Progress saved. Run hunt status to reconnect.",
          actions: result.finished ? [...(snapshot?.replay ? ["keyboard confirm"] : []), "cat core.log", "vault", "rewards", "replay"] : ["hunt", "missions"],
        };
      }
      case "incorrect": return { failed: true, incorrect: true, output: mission.title, actions: ["submit", "hint", "hunt"] };
      case "complete": return { failed: true, output: complete, actions: ["hunt status"] };
      default: return { failed: true, output: usage };
    }
  }

  const progress = await getProgress(false, command === "hunt" || command === "hunt status" || command === "missions");
  if (!progress) return signIn;
  const { username, xp, completed, missions, briefing } = progress;
  if (command === "whoami" || command === "logout") {
    return { output: `Signed in as @${username}`, auth: "logout" };
  }
  const current = missions.find(mission => !mission.solved);
  const opensSection = briefing?.action.startsWith("open ");
  const needsInteractive = focusMode && opensSection;
  const ending = missions.find(mission => mission.id === 8 && mission.solved)?.memory;
  if (command === "memories" || command === "cat core.log") {
    const archive = missions.filter(mission => mission.memory)
      .map(mission => `[${String(mission.id).padStart(2, "0")}] ${mission.memory}`).join("\n");
    if (command === "memories") return {
      output: archive || "No memories recovered yet.",
      actions: ["hunt"],
    };
    if (briefing?.action === command) return {
      output: [briefing.text, briefing.data, archive].join("\n\n"),
      actions: ["submit", "hint"],
    };
  }
  if (command.startsWith("cat ") || command === "listen" || command === "ping.echo()") {
    if (briefing?.action !== command || !briefing.data) {
      return { failed: true, output: "That transmission isn’t active. Run hunt for your current clue.", actions: ["hunt"] };
    }
    return { output: briefing.text + "\n\n" + briefing.data, actions: ["submit", "hint"] };
  }
  const mission = command === "hunt" && current && briefing ? {
    season: progress.replay ? "Lost Ping · Replay" : "Lost Ping", number: current.id, title: current.title, difficulty: current.difficulty,
    solved: completed, total: missions.length, xp,
  } : undefined;
  const lines = mission ? [] : command === "hunt status"
    ? [`${completed}/${missions.length} solved   ·   ${xp} XP`]
    : ["Operation Lost Ping", `@${username} · ${xp} XP · ${completed}/${missions.length} solved`];
  if (command === "missions") {
    for (const mission of missions) {
      const state = mission.solved ? "✓" : mission === current ? "→" : "Locked";
      lines.push(`${state} ${mission.title} · ${mission.difficulty} · ${mission.points} XP`);
    }
  } else if (current && !mission) {
    lines.push(`Next · ${current.title} · ${current.points} XP`);
  }
  if (!missions.length) lines.push("Waiting for the first transmission.");
  else if (!current) lines.push(ending ? "Ping is home. All memories restored." : complete);
  else if (briefing && command !== "missions") {
    lines.push(briefing.text);
    if (needsInteractive) lines.push("Run interactive to leave Focus Mode, then reopen the terminal and run hunt.");
    else if (opensSection) lines.push("Reopen the terminal with Ctrl + ` or hold Ping.");
    if (command === "hunt") lines.push(usage);
  }
  const actions = briefing && command !== "missions" ? [needsInteractive ? "interactive" : briefing.action] : [];
  if (progress.completedAt) {
    if (!current) {
      lines.push("A second transmission is waiting. Run cat core.log.");
      actions.push("cat core.log", "ghost_protocol");
    }
    actions.push("vault", "rewards", "stats", "replay", "equip");
  }
  actions.push(command === "missions" ? "hunt status" : "missions");
  if (current) actions.push("hint", "submit");
  if (completed) actions.push("memories");
  if (!current) actions.push("profile", "leaderboard");
  return { output: lines.join("\n"), mission, actions, ping: command === "hunt" ? ending : undefined };
}
