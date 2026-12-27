export type HuntReply = {
  output: string;
  packets?: [string, string][];
  instructions?: string;
  actions?: string[];
  auth?: "login" | "logout";
  reward?: number;
  ping?: string;
  masked?: boolean;
};

type Mission = { id: number; title: string; difficulty: string; points: number; solved: boolean };
export type Progress = { username: string; xp: number; completed: number; missions: Mission[] };

const signIn: HuntReply = {
  output: "Operation Lost Ping\nSign in to save your progress across devices.",
  auth: "login",
};
const usage = "Type submit BIKASH{your_answer} with the word you recovered.";
const complete = "All available missions solved.";

export async function runHunt(command: string, flag: string, getProgress: () => Promise<Progress | null>): Promise<HuntReply> {
  if (command === ".classified") {
    return {
      output: "",
      ping: "I lost part of my memory on the way to Pokhara. Can you read the last transmission?",
      actions: ["cat memory.log", "hunt"],
    };
  }
  if (command === "cat memory.log" || command === "cat .classified/memory.log") {
    return {
      output: "Six packets arrived out of order.",
      packets: [["03", "G"], ["01", "S"], ["05", "A"], ["06", "L"], ["04", "N"], ["02", "I"]],
      instructions: "Rebuild the word in lowercase. " + usage,
      actions: ["submit", "hint", "hunt status"],
    };
  }
  if (command === "submit" && !flag) return { output: usage };

  if (command === "hint" || command === "submit") {
    const response = await fetch("/api/hunt/" + command, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flag }),
    });
    if (response.status === 401) return signIn;
    if (response.status === 429) return { output: "Five attempts in a minute. Wait a minute before trying again." };
    if (response.status === 400) return { output: usage };
    if (!response.ok) throw new Error("Hunt unavailable");
    const result = await response.json();
    switch (result.status) {
      case "hint": return { output: result.hint ?? "No hint available.", actions: ["submit"] };
      case "solved": return {
        output: result.title ?? "Flag accepted",
        reward: result.points,
        ping: "I remember that transmission now!",
      };
      case "incorrect": return { output: "That flag didn’t match. Check the packet order.", actions: ["submit", "hint"] };
      case "complete": return { output: complete, actions: ["hunt status"] };
      default: return { output: usage };
    }
  }

  const progress = await getProgress();
  if (!progress) return signIn;
  const { username, xp, completed, missions } = progress;
  if (command === "whoami" || command === "logout") {
    return { output: `Signed in as @${username}`, auth: "logout" };
  }
  const current = missions.find(mission => !mission.solved);
  const lines = command === "hunt status"
    ? [`${completed}/${missions.length} solved   ·   ${xp} XP`]
    : ["Operation Lost Ping", `@${username} · ${xp} XP · ${completed}/${missions.length} solved`];
  if (command === "missions") {
    for (const mission of missions) {
      const state = mission.solved ? "✓" : mission === current ? "→" : "Locked";
      lines.push(`${state} ${mission.title} · ${mission.difficulty} · ${mission.points} XP`);
    }
  } else if (current) {
    lines.push(`Next · ${current.title} · ${current.points} XP`);
  }
  if (!missions.length) lines.push("Waiting for the first transmission.");
  else if (!current) lines.push(complete);
  else if (current.id === 1) lines.push("Look for a hidden directory with ls -a.");
  if (command === "hunt status" && !current) return { output: lines.join("\n") };
  const actions = current?.id === 1 ? ["ls -a"] : [];
  actions.push(command === "missions" ? "hunt status" : "missions");
  if (current) actions.push("hint", "submit");
  return { output: lines.join("\n"), actions };
}
