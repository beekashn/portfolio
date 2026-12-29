import { gameRequest, type GameRequest } from "../queries/gameplay";
import type { HuntReply } from "../hunt-terminal";
import { endings } from "./endings";
import type { CampaignAction, playCampaign } from "./engine";

type ResponseData = Awaited<ReturnType<typeof playCampaign>>;
type Run = Extract<ResponseData, { status: "progress" }> & { receivedAt: number };
type Result = Exclude<ResponseData, { status: "progress" }> | Run;
type Mission = Run["missions"][number];
export type Channel = Run | "receiver" | "recovered" | "ready" | null;
export type SignalReply = HuntReply & { channel?: Channel; speech?: string };

const code = (n: number) => "g" + String(n).padStart(2, "0");
const log = (n: number) => "cat " + code(n) + ".log";
const fail = (output: string, actions = ["missions"]): SignalReply => ({ failed: true, output, actions });
const receiver = "cat core.log";
const start = "ghost_protocol";
const recovered: SignalReply = {
  channel: "recovered", output: "Receiver restored. Run listen to connect.", actions: ["listen", "hunt"],
};

async function transmission({ type, ...body }: CampaignAction, send: GameRequest): Promise<Result> {
  const response = await send(type, { seasonId: 2, ...body });
  if (response.status === 401) return { status: "unauthorized" };
  if (!response.ok && ![400, 403, 409, 429].includes(response.status)) throw new Error("Signal unavailable");
  const data: ResponseData = await response.json();
  return data.status === "progress" ? { ...data, receivedAt: Date.now() } : data;
}

// Opening the timeline must never create a timed run.
export async function previewSignal(username: string, signal: AbortSignal): Promise<Channel> {
  const state = await transmission({ type: "status" }, (type, body) => gameRequest(type, body, signal));
  if (state.status === "receiverRequired") return "receiver";
  if (state.status === "locked" || state.status === "unauthorized") return null;
  if (state.status === "progress" || state.status === "ready") {
    if (state.username !== username) return null;
    return state.status === "progress" ? state : "ready";
  }
  throw new Error("Signal unavailable");
}

function summary(run: Run) {
  return ["Ghost Signal", run.replay ? "Replay" : "S2", run.solved + "/" + run.missions.length, run.xp + " XP"].join(" · ");
}

function briefing(run: Run, mission?: Mission): SignalReply {
  if (!mission || "locked" in mission) return fail("Transmission unavailable.");
  const actions: string[] = [];
  const files = "files" in mission ? mission.files : undefined;
  const archived = mission.solved;
  if (mission.number === 1) {
    for (const clip of run.recordings ?? []) actions.push("play " + clip.file);
  }
  if (files?.["history.log"]) actions.push("git log");
  if (archived) actions.push("echo " + mission.number, "missions");
  else actions.push("submit", "hint", "help");
  return {
    output: archived ? mission.memory : "task" in mission ? mission.task : "",
    mission: {
      season: run.replay ? "Ghost Signal · Replay" : "Ghost Signal",
      number: mission.number, title: mission.title, difficulty: mission.difficulty,
      solved: run.solved, total: run.missions.length, xp: run.xp,
      log: "log" in mission ? mission.log : undefined, files,
      format: "format" in mission ? mission.format : undefined,
    },
    actions,
  };
}

export function revisionDiff(before: string, after: string) {
  const left = before.split("\n");
  const right = after.split("\n");
  const changes = [];
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    if (left[i] === right[i]) continue;
    if (left[i] !== undefined) changes.push("− " + left[i]);
    if (right[i] !== undefined) changes.push("+ " + right[i]);
  }
  return changes.join("\n") || "Identical revisions.";
}

// Only inspect evidence already returned for the current run. No shell or filesystem access.
function evidence(run: Run, line: string, current?: Mission): SignalReply {
  const [verb, arg, other, extra] = line.split(/\s+/);
  const path = (verb === "grep" ? other : arg)?.replace(/^(?:\/?\.classified\/|\.\/)/, "");
  const archive = /^g0?(\d+)(?:\.log|\/(.*))?$/.exec(path ?? "");
  const mission = archive ? run.missions.find(m => m.number === Number(archive[1])) : current;
  if (verb === "play" || (verb === "cat" && path?.endsWith(".wav"))) {
    const clip = run.recordings?.find(item => item.file === path);
    if (!clip || other) return fail("Recording unavailable.", [log(1)]);
    return {
      output: clip.file + " · " + clip.stamp + "\n" + clip.text,
      speech: verb === "play" && !clip.damaged ? clip.text : undefined,
      actions: [log(1), "missions"],
    };
  }
  if (verb === "git" || verb === "diff") {
    const repo = run.missions.find(m => "files" in m && m.files?.["history.log"]);
    if (!repo || !("files" in repo) || !repo.files) return fail("No repository available yet.");
    const files = repo.files;
    const actions = [log(repo.number)];
    if (line === "git log") return { output: files["history.log"], actions };
    const after = files[other + ".rev"];
    if (!extra && after && verb === "git" && arg === "show") return { output: after, actions };
    const before = files[arg + ".rev"];
    if (!extra && before && after && verb === "diff") {
      return { output: revisionDiff(before, after), actions };
    }
    return fail("Use git log, git show <revision> or diff <older> <newer>.", ["git log"]);
  }
  if (verb === "cat" && archive && path.endsWith(".log") && !path.includes("/") && !other) {
    return briefing(run, mission);
  }
  if (verb === "ls" && (!arg || arg === ".classified")) {
    const actions = run.missions.filter(m => !("locked" in m)).map(m => log(m.number));
    if (current && "files" in current && current.files) actions.push("ls " + code(current.number));
    return { output: "Available transmissions", actions };
  }
  if (!mission || "locked" in mission) return fail("Transmission unavailable.");
  const files = "files" in mission && mission.files;
  const actions = [log(mission.number), "missions"];
  if (verb === "ls" && archive && !archive[2]) {
    return files ? { output: Object.keys(files).join("\n"), actions } : briefing(run, mission);
  }
  const file = archive ? archive[2] : path;
  if (!files || !file || !Object.hasOwn(files, file) || extra || (verb === "cat" && other)) {
    return fail("Use cat <file> or grep <word> <file>.", actions);
  }
  const output = verb === "grep"
    ? files[file].split("\n").filter(row => row.toLowerCase().includes(arg)).join("\n")
    : files[file];
  return output ? { output, actions } : fail("No matching lines.", actions);
}

const help = [
  "missions           Read the current transmission",
  "ls / ls g01        List unlocked logs or files for one mission",
  "play <file.wav>    Listen to a recording with its transcript",
  "cat <file>         Read a recording or evidence file silently",
  "cat g01.log        Reopen a transmission by number",
  "cat g03/<file>     Read an earlier case file",
  "grep <word> <file> Filter evidence lines",
  "git log / git show <id> / diff <a> <b>   Inspect recovered revisions",
  "hint / hint 2 / hint 3   Request progressively stronger clues",
  "submit BIKASH{...} Check an answer",
  "memories / echo 1  Review a solved mission or recover its echo",
  "voice / route      Revisit the decisions after 04 and 07",
  "endings            Open The Ninth Memory after completing the season",
  "replay / revisit   Start a timed replay or inspect the original archive",
  "equip <finish>     Wear a collected finish",
  "community          Open Community Events",
  "hunt status        Refresh this run",
  "hunt               Return to Lost Ping",
].join("\n");

function resolutions(state: Extract<Result, { status: "endings" }>, id?: string): SignalReply {
  const { options, voice, route, echoes, total } = state;
  const choices = ["voice apart", "voice sync", "route home", "route trace"];
  if (id) {
    const item = endings.find(e => e.id === id);
    const option = options.find(e => e.id === id);
    if (!item || !option) return fail("Unknown resolution. Choose an ending by name.", ["endings"]);
    if (option.missing.length) return fail(item.name + " needs " + option.missing.join(", ") + ".", ["revisit", ...option.missing, "endings"]);
    return {
      output: item.name + " · " + item.finish + "\n" + item.action +
        (option.saved ? "\nReplay this ending?" : "\nConfirm to save this ending. You can still collect the others."),
      actions: ["confirm " + id, "endings"],
    };
  }
  const suggested = route === "trace" ? "unknown" : voice === "sync" ? "merge" : "home";
  const rows = endings.map(item => {
    const option = options.find(o => o.id === item.id)!;
    const status = option.saved ? "✓ Collected" : option.missing.length ? "Needs " + option.missing.join(", ")
      : item.id === suggested ? "Suggested" : "Available";
    return item.name + " · " + status;
  });
  return {
    output: [
      "The Ninth Memory · Ping + Ghost",
      "Voices " + (voice || "undecided") + " · Route " + (route || "undecided"),
      rows.join("\n"),
      "The 100% Club · 2/2 seasons · " + echoes.length + "/" + total + " echoes · " +
        options.filter(o => o.saved).length + "/" + options.length + " endings",
    ].join("\n\n"),
    actions: [...endings.map(e => "ending " + e.id), ...choices, "revisit", "replay"],
  };
}

const decisionLines = {
  apart: "Ping and Ghost keep separate channels. Either voice can carry the recorder home.",
  sync: "The voices line up. A shared memory is now possible.",
  home: "The flight path points back to Phewa Lake.",
  trace: "The signal leads away from the flight path. Review echoes 06 and 07.",
};

export async function runSignal(line: string, channel: Channel, send: GameRequest): Promise<SignalReply> {
  // These POSTs read explicit terminal snapshots. Only a command can start or change a run.
  const request = (action: CampaignAction) => transmission(action,
    ["status", "original", "receiver", "endings"].includes(action.type) ? gameRequest : send);
  const [verb, arg, choice, extra] = line.split(/\s+/);
  const run = typeof channel === "object" ? channel : null;
  const current = run?.missions.find(m => "task" in m);
  const answer = (value: string) => ({ answer: value, requestId: crypto.randomUUID() });
  let result: Result;
  if (line === receiver) result = await request({ type: "receiver" });
  else if (line === "listen" && !run) result = await request({ type: "listen" });
  else if (line === start) result = await request({ type: "start" });
  else if (line === "revisit") result = await request({ type: "original" });
  else if (line === "keyboard confirm") result = await request({ type: "keyboard" });
  else if (verb === "voice" || verb === "route") {
    if (verb === "voice" && !choice && (arg === "apart" || arg === "sync")) result = await request({ type: "voice", value: arg });
    else if (verb === "route" && !choice && (arg === "home" || arg === "trace")) result = await request({ type: "route", value: arg });
    else return verb === "voice"
      ? { output: "Keep the voices separate or synchronize them? You can change this after mission 04.", actions: ["voice apart", "voice sync"] }
      : { output: "Follow Ping home or trace the sender? You can change this after mission 07.", actions: ["route home", "route trace"] };
  } else if (line === "endings" || verb === "ending") {
    result = await request({ type: "endings" });
  } else if (verb === "confirm") {
    const item = endings.find(e => e.id === arg);
    if (!item || choice) return fail("Preview an ending first.", ["endings"]);
    result = await request({ type: "confirm", value: item.id });
  } else if (channel === "receiver" && line === "hint") result = await request({ type: "receiverHint" });
  else if (channel === "receiver" && verb === "submit") {
    result = await request({ type: "entry", ...answer(line.slice(6).trim()) });
  } else if (!run || line === "hunt status" || line === "missions" || line === "listen") {
    result = await request({ type: "status" });
  } else if (line === "help") {
    return { output: help, actions: ["missions", "memories", "hunt"] };
  } else if (line === "memories") {
    const solved = run.missions.filter(m => "memory" in m);
    return {
      output: [summary(run), ...solved.map(m => code(m.number).toUpperCase() + " · " + m.title +
        (m.recovered ? " · Echo recovered" : "") + "\n" + m.memory)].join("\n\n"),
      actions: [...solved.map(m => "echo " + m.number), ...(run.completedAt ? ["endings", "hunt status"] : ["missions"])],
    };
  } else if (verb === "echo") {
    const m = run.missions.find(m => m.number === Number(arg));
    if (!m || !("memory" in m) || !m.echo || !m.details || extra) return fail("Use echo <solved mission number>.", ["memories"]);
    if (m.recovered) return { output: "Echo " + arg + " recovered.", actions: ["memories", run.completedAt ? "endings" : "missions"] };
    const options = m.details.map(detail => "echo " + m.number + " " + detail);
    if (!choice) return {
      output: [m.memory, m.echo, ...options].join("\n"),
      actions: options.map(option => option.split(" · ")[0]),
    };
    result = await request({ type: "echo", runId: run.runId, mission: m.number, ...answer(choice) });
  } else if (verb === "submit" || verb === "hint") {
    if (!current) return fail("All missions solved.", ["memories", "hunt"]);
    const target = { runId: run.runId, mission: current.number };
    if (verb === "submit") {
      result = await request({ type: "submit", ...target, ...answer(line.slice(6).trim()) });
    } else {
      if (choice || (arg && !/^[123]$/.test(arg))) return fail("Use hint, hint 2 or hint 3.");
      result = await request({ type: "hint", ...target, depth: arg === "3" ? 3 : arg === "2" ? 2 : 1 });
    }
  } else if (line === "replay start" && run.completedAt) {
    result = await request({ type: "replay" });
  } else if (line === "replay archive" && run.replay) {
    result = await request({ type: "archive", runId: run.runId });
  } else if (verb === "replay") {
    if (run.replay) return { output: "Archive this replay to end it, or revisit the original files while the clock keeps running.", actions: ["replay archive", "revisit", "missions"] };
    if (!run.completedAt) return fail("Complete Ghost Signal first.");
    return { output: "Start a fresh timed replay? Your original score stays on the leaderboard. For Keyboard Warrior, use only the keyboard and run keyboard confirm after finishing.", actions: ["replay start", "revisit", "endings"] };
  } else return evidence(run, line, current);

  if (result.status === "receiverRequired") result = await request({ type: "receiver" });
  switch (result.status) {
    case "unauthorized": return { output: "Sign in to reconnect.", auth: "login", channel: null, failed: true };
    case "locked":
      if (verb === "voice" || verb === "route") return fail("Complete mission " + (verb === "voice" ? "04" : "07") + " first.");
      if (verb === "confirm") return fail("This ending needs another decision or echo. Review its requirements.", ["endings"]);
      if (verb === "keyboard") return fail("Finish a timed replay before confirming.", ["replay"]);
      if (verb === "endings" || verb === "ending" || verb === "replay") return fail("Complete Ghost Signal first.");
      return fail("Transmission locked. Run hunt for your current clue.", ["hunt"]);
    case "keyboard": return { output: "Keyboard-only replay recorded · self-reported", badge: result.badge, actions: ["profile", "endings"] };
    case "choice": return { output: decisionLines[result.value], actions: [result.finished ? "endings" : "missions", verb] };
    case "endings": return resolutions(result, arg);
    case "finale": {
      const item = endings.find(e => e.id === result.id)!;
      return {
        output: result.text, scene: item.id, badge: result.badge,
        actions: ["equip " + item.id, "endings", "replay"],
      };
    }
    case "limited": return fail("Five attempts in a minute. Wait a minute before trying again.", [run ? "missions" : receiver]);
    case "stale": return fail("Progress changed. Reopen the current transmission.", [run ? "missions" : receiver]);
    case "invalid": return fail(verb === "echo" ? "Choose one of the listed echoes." :
      "Use submit BIKASH{" + (current && "format" in current ? current.format : "eight_digits") + "}.",
      [verb === "echo" ? "echo " + arg : run ? "missions" : receiver]);
    case "receiver":
      if (run) return { output: "Receiver online.", actions: ["missions", "hunt"] };
      if (result.recovered) return recovered;
      return { channel: "receiver", output: [result.task, result.log, "Type submit BIKASH{eight_digits}."].join("\n\n"), actions: ["submit", "hint", "hunt"] };
    case "ready":
    case "unlocked": return { channel: "ready", badge: result.status === "unlocked" ? result.badge : undefined,
      output: "Receiver online. Run ghost_protocol to start or resume the timed investigation. The clock includes breaks.", actions: [start, "hunt"] };
    case "hint": {
      const actions = ["submit"];
      const depth = "depth" in result ? result.depth : undefined;
      if (depth && depth < 3) actions.push("hint " + (depth + 1));
      actions.push(run ? "missions" : receiver);
      return { output: result.hint, actions };
    }
    case "incorrect": return verb === "echo" ? fail("Echo mismatch.", ["echo " + arg, "memories"])
      : { ...fail(current?.title ?? "Receiver", ["submit", "hint", run ? "missions" : receiver]), incorrect: true };
    case "correct":
      if (verb !== "echo") return recovered;
      if (!run) break;
      return {
        channel: { ...run, missions: run.missions.map(m => m.number === Number(arg) ? { ...m, recovered: true } : m) },
        output: "Echo " + arg + " recovered.", actions: ["memories", run.completedAt ? "endings" : "missions"],
        badge: "badge" in result && typeof result.badge === "string" ? result.badge : undefined,
      };
    case "solved": {
      // A failed refresh must never turn a saved solve into a failed submission.
      const next = await request({ type: "status" }).catch(() => null);
      return {
        channel: next?.status === "progress" ? next : "ready",
        output: result.title, finished: result.finished,
        nextTitle: next?.status === "progress" ? next.missions.find(m => "task" in m)?.title : undefined,
        reward: result.xp, ping: result.memory, badge: result.badge,
        actions: [result.finished ? "endings" : "missions",
          ...(current?.number === 4 ? ["voice apart", "voice sync"] : current?.number === 7 ? ["route home", "route trace"] : []),
          "echo " + current?.number, ...(result.finished && run?.replay ? ["keyboard confirm"] : []), result.finished ? "replay" : "hunt"],
      };
    }
    case "archived": return runSignal("missions", "ready", send);
    case "progress": {
      if (line === "revisit") return { ...await runSignal("memories", result, send), channel: result };
      const active = result.missions.find(m => "task" in m);
      if (active && line !== "hunt status") return { channel: result, ...briefing(result, active) };
      return {
        channel: result, output: summary(result) + (result.completedAt ? " · Completed" : ""),
        actions: [active ? "missions" : "memories", ...(result.originalCompletedAt ? ["endings", "replay"] : []), "hunt"],
      };
    }
  }
  return fail("Transmission unavailable.", ["hunt status"]);
}
