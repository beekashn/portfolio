import { projects } from "./projects";
import type { Progress } from "./hunt-terminal";
import { contactEmail, education, experience, githubUrl, linkedinUrl, navItems, profile, skillGroups, stats } from "./site-data";

export const sections = [{ id: "home", label: "Home" }, ...navItems];
export const themes = ["classic", "amber", "ocean", "matrix", "sunrise"];

// Usage, short help and the longer note shown by man.
const manual = [
  ["help", "List commands and shortcuts", "Use man followed by a command for details. Try man split."],
  ["ls [-a] [path]", "List files and folders", "Select a folder to enter it or a file to read it. Try ls /projects or ls -a ~ for hidden folders."],
  ["cd [path]", "Change directory", "Try cd projects; ls. Use cd .. to go up or cd ~ to return to the root. Each pane has its own directory."],
  ["pwd", "Show the current path", "The portfolio root is / and appears as ~ in your prompt."],
  ["history", "List recent commands", "Show this pane’s previous commands in order. Submitted flags are excluded. Use clear or boot to erase history."],
  ["open [section]", "Visit a portfolio section", "Use open projects or just projects to jump to the page. Use open . for the current section."],
  ["tree [-a] [path]", "Explore the portfolio files", "Use tree -a ~ to include hunt files. Try tree /projects to see project notes."],
  ["cat <file>", "Read a file", "Try cat /about/bio.txt or cd projects; cat properties-api.md. Press Tab to complete a path."],
  ["neofetch", "Meet Ping and Bikash", "Show the portfolio profile, stack, current view and terminal theme."],
  ["theme [name]", "Change terminal colors", "Themes include " + themes.join(", ") + ". Finish Operation Lost Ping to unlock sunrise. Use theme classic to reset."],
  ["split [close]", "Open a second terminal pane", "Each pane keeps its own commands and history. Select a pane to use it. On small screens, switch using the pane names. Use split close to close the current pane."],
  ["boot", "Restore the welcome screen", "Return to the root, clear this pane’s history and show the welcome screen. Hunt progress is preserved."],
  ["man <command>", "Read a command manual", "Try man theme or man hunt status."],
  ["focus", "Open Focus Mode", "Switch to the printable résumé. Use interactive to switch back."],
  ["interactive", "Return to the interactive portfolio", "Leave Focus Mode and restore the interactive sections."],
  ["grid", "Toggle developer mode", "Move the pointer over a section to inspect its layout. Alt + Shift + G also toggles the grid."],
  ["hunt", "Open Operation Lost Ping", "Sign in with GitHub to save progress. Follow the current clue and use hint if you get stuck."],
  ["hunt status", "Check progress and XP", "Show completed missions and the next available clue."],
  ["missions", "List available missions", "See each mission’s difficulty, XP and unlock status."],
  ["community", "Open Community Events", "Recover a weekly fragment or view the event standings. Sign in to contribute. Campaign XP stays unchanged."],
  ["leaderboard", "Browse public rankings", "Select a player to view badges. Use profile to manage your visibility."],
  ["profile", "View stats and leaderboard settings", "Join or leave the public leaderboard without losing progress."],
  ["stats", "View hunt statistics", "See elapsed time, attempts, accuracy and the share of players who solved each mission. Time includes breaks."],
  ["badges", "View earned and locked badges", "Open your profile to see badge milestones."],
  ["rewards", "View completion rewards", "Solve all eight missions to unlock Golden Ping, your certificate and the Sunrise theme."],
  ["memories", "Read Ping’s recovered memories", "Replay the story fragments earned from solved missions."],
  ["ping.echo()", "Read the console transmission", "Run this here or in the browser console when the active mission asks for it."],
  ["listen", "Listen to Ping’s headset", "Play the transmission when your active mission unlocks it."],
  ["hint", "Reveal a hint", "Ask Ping for a clue about the current mission."],
  ["submit <flag>", "Check a recovered flag", "Use submit BIKASH{your_answer} with lowercase letters or digits. Submitted answers are excluded from history search."],
  ["whoami", "Show your hunt account", "Check which GitHub account is connected."],
  ["logout", "Show the sign-out button", "Select Sign out to end your session. Your progress is saved."],
  ["cheatsheet", "Explore shortcuts and secrets", "Open a topic to read it. The aliases secrets and ? also work."],
  ["clear", "Clear this pane", "Remove this pane’s transcript and searchable command history."],
  ["exit", "Close this pane or terminal", "With two panes, close the current pane. Esc closes the whole terminal."],
];

const commands = manual.map(([usage]) => usage.replace(/ (?:<|\[).*/, ""));
const aliases: Record<string, string> = { "?": "cheatsheet", secrets: "cheatsheet", "developer mode": "grid", "ls -a": "ls", "tree -a": "tree", "split close": "split" };
const shortcuts = [
  [";", "Run commands in order, e.g. neofetch; theme matrix; split; tree -a"],
  ["&&", "Run the next command on success, e.g. cd projects && ls"],
  ["||", "Run the next command on failure, e.g. cat missing.txt || help"],
  ["→", "Accept the faded suggestion at the end of the line."],
  ["Tab", "Complete a command or filename. Press again to cycle."],
  ["Ctrl + R", "Search history. Repeat for older matches, Enter to edit, Esc to cancel."],
  ["↑ / ↓", "Recall commands or return to your draft."],
];

const vaultManual = ["vault", "Open the secret Vault", "Visit your recovered memories and rewards. Use ls -a ~ to find .vault/."];
const signalManual = ["ghost_protocol", "Start or resume Ghost Signal", "Read cat core.log and restore the receiver first. Running ghost_protocol starts the timer. Use hunt to return to Lost Ping."];
const rewardsManual = [
  vaultManual, signalManual,
  ["replay", "View timed replay options", "Use replay start to play again and replay archive to end a replay. Your original score stays saved."],
  ["equip", "List your Ping finishes", "Use equip followed by the name of an unlocked finish. You can also switch finishes in the Vault."],
];
export function helpText(unlocked: boolean) {
  const pages = unlocked ? [...manual, ...rewardsManual] : manual;
  return [...pages, ...shortcuts].map(([usage, summary]) => usage.padEnd(18) + summary).join("\n");
}

export function manualPage(command: string, unlocked = false) {
  if (!command) return { failed: true, output: "Usage: man <command>\nTry man theme or man split." };
  const key = Object.hasOwn(aliases, command) ? aliases[command] : command;
  const page = manual[commands.indexOf(key)] ?? (unlocked && rewardsManual.find(([name]) => name === key));
  return page ? { failed: false, output: `${page[0]}  ·  ${page[1]}\n${page[2]}` }
    : { failed: true, output: `No manual for “${command}”. Try help.` };
}

export function commandParts(input: string) {
  const tokens = input.split(/(&&|\|\||[;\r\n]+)/);
  const parts = [];
  for (let i = 0; i < tokens.length; i += 2) {
    const line = tokens[i].trim();
    const operator = tokens[i - 1] ?? "";
    if (!line && [operator, tokens[i + 1]].some(op => op === "&&" || op === "||")) return null;
    if (line) parts.push({ line, operator });
  }
  return parts;
}

export function shouldRun(operator: string, failed: boolean) {
  if (operator === "&&") return !failed;
  if (operator === "||") return failed;
  return true;
}

const files = new Map<string, string>([
  ["/home/readme.md", [profile.name, profile.bio, "Try tree ~ to explore or open projects to visit the site."].join("\n")],
  ["/about/bio.txt", [profile.name, profile.role, profile.location, profile.bio].join("\n")],
  ["/about/stats.txt", stats.map(stat => `${stat.label}: ${stat.value}`).join("\n")],
  ["/skills/stack.txt", skillGroups.map(group =>
    group.title + "\n" + group.items.map(item => item.name).join(" · ")
  ).join("\n\n")],
  ["/journey/timeline.txt", [...experience, ...education].map(item =>
    `${item.period} · ${item.title}\n${item.meta}\n${item.summary}`
  ).join("\n\n")],
  ["/contact/links.txt", [contactEmail, githubUrl, linkedinUrl].join("\n")],
]);

for (const { id, title, description, stack, highlights } of projects) {
  files.set(`/projects/${id}.md`, [
    title, description, stack.map(tool => tool.name).join(" · "),
    ...highlights.map(item => `• ${item.title} — ${item.description}`),
  ].join("\n"));
}

const folders = sections.map(({ id }) => id);
const hidden = ".classified";
export const vaultPath = "/.vault";
const vaultGuide = "Run vault to open your memories and rewards. Use cd .. to return to the portfolio.";
const missionFiles = ["memory.log", "shore.txt", "core.log"];

function isFolder(path: string, player?: Progress | null) {
  return path === "/" || path === "/" + hidden || folders.includes(path.slice(1))
    || (path === vaultPath && !!player?.completedAt);
}

// Only resolve paths inside the in-memory portfolio.
function resolvePath(cwd: string, input: string, player?: Progress | null) {
  const absolute = input.startsWith("/") || input === "~" || input.startsWith("~/");
  let path = absolute ? "/" : cwd;
  for (const part of input.replace(/^~(?=\/|$)/, "").split("/")) {
    if (!isFolder(path, player)) return;
    if (!part || part === ".") continue;
    if (part === "..") path = path.slice(0, path.lastIndexOf("/")) || "/";
    else path = path === "/" ? "/" + part : path + "/" + part;
  }
  return path;
}

export type Listing = { path: string; names: string[] };

export function listDirectory(path: string, all = false, player?: Progress | null): Listing {
  if (path === "/") {
    const names = [...folders];
    if (all) names.push(hidden);
    if (all && player?.completedAt) names.push(vaultPath.slice(1));
    return { path, names: names.map(name => name + "/") };
  }
  if (path === vaultPath && player?.completedAt) return { path, names: ["readme.txt", "memories.log"] };
  if (path === "/" + hidden) {
    const action = player?.briefing?.action;
    const names = ["memory.log"];
    if (action?.startsWith("cat ") && action !== "cat memory.log") names.push(action.slice(4));
    if (player?.completedAt && !names.includes("core.log")) names.push("core.log");
    return { path, names };
  }
  const names = [...files.keys()].filter(file => file.startsWith(path + "/")).map(file => file.slice(path.length + 1));
  return { path, names };
}

function treeText({ path, names }: Listing, player?: Progress | null) {
  const lines = [path === "/" ? "portfolio/" : path.slice(1) + "/"];
  names.forEach((name, i) => {
    const last = i === names.length - 1;
    lines.push((last ? "└── " : "├── ") + name);
    if (!name.endsWith("/")) return;
    const children = listDirectory("/" + name.slice(0, -1), false, player).names;
    children.forEach((child, j) => {
      lines.push((last ? "    " : "│   ") + (j === children.length - 1 ? "└── " : "├── ") + child);
    });
  });
  return lines.join("\n");
}

type FileResult = {
  output: string;
  failed?: boolean;
  directory?: string;
  listing?: Listing;
  mission?: string;
  actions?: string[];
  hunt?: boolean;
};

export function fileCommand(line: string, cwd: string, player?: Progress | null): FileResult | undefined {
  const [cmd, ...args] = line.split(/\s+/);
  if (cmd === "pwd") return { output: args.length ? "Usage: pwd" : cwd, failed: !!args.length };
  if (!["cd", "ls", "cat", "tree"].includes(cmd)) return;
  const all = (cmd === "ls" || cmd === "tree") && args[0] === "-a";
  if (all) args.shift();
  if (args.length > 1 || (cmd === "cat" && !args.length)) return { output: manualPage(cmd).output, failed: true };
  const input = args[0] ?? (cmd === "cd" ? "~" : ".");
  // Mission shortcuts from Ping and saved hints work from any directory.
  const shortcut = cmd === "cat" && missionFiles.includes(input);
  const path = shortcut ? "/" + hidden + "/" + input
    : resolvePath(input.startsWith(hidden + "/") ? "/" : cwd, input, player);
  if (!path) return { failed: true, output: `${cmd}: ${input}: invalid path` };
  if (isFolder(path, player)) {
    if (cmd === "cd" && path === vaultPath) {
      return { output: vaultGuide, directory: path, hunt: true, actions: ["vault", "ls"] };
    }
    if (cmd === "cd") return {
      output: "", directory: path, mission: path === "/" + hidden ? hidden : undefined,
    };
    if (cmd === "cat") return { failed: true, output: `cat: ${input} is a directory. Try ls ${input}.` };
    const listing = listDirectory(path, all, player);
    const hunt = path === vaultPath || path === "/" + hidden || (path === "/" && all);
    return cmd === "tree" ? { output: treeText(listing, player), hunt } : { output: "", listing, hunt };
  }
  const name = path.slice(path.lastIndexOf("/") + 1);
  if (player?.completedAt && path.startsWith(vaultPath + "/") && listDirectory(vaultPath, false, player).names.includes(name)) {
    if (cmd === "cd") return { failed: true, output: `cd: ${input} is a file. Try cat ${input}.`, hunt: true };
    if (cmd !== "cat") return { output: name, hunt: true };
    return name === "memories.log" ? { output: "", mission: "memories" }
      : { output: vaultGuide, hunt: true, actions: ["vault"] };
  }
  const mission = path === "/" + hidden + "/" + name && missionFiles.includes(name);
  const content = files.get(path);
  if (content === undefined && !mission) return { failed: true, output: `${cmd}: ${input}: no such file or directory. Try ls.` };
  if (cmd === "cd") return { failed: true, output: `cd: ${input} is a file. Try cat ${input}.` };
  if (cmd === "cat" && mission) return { output: "", mission: "cat " + name };
  return { output: cmd === "cat" ? content ?? "" : name, hunt: mission };
}

export function completions(query: string, cwd: string, player?: Progress | null) {
  const prefix = query.trimStart().toLowerCase();
  if (!prefix || /^submit\s/.test(prefix)) return [];
  const match = /^(cd|ls|tree|cat|open)\s+(-a\s+)?(\S*)$/.exec(prefix);
  if (match) {
    const [, cmd, flag, input] = match;
    const base = input.slice(0, input.lastIndexOf("/") + 1);
    const start = prefix.slice(0, prefix.length - input.length);
    const path = resolvePath(cmd === "open" || base === ".classified/" ? "/" : cwd, base, player);
    if (!path || !isFolder(path, player)) return [];
    const showHidden = cmd !== "open" && input.slice(base.length).startsWith(".");
    const { names } = listDirectory(path, showHidden, player);
    const options = new Set<string>();
    if (cmd === "cat") {
      if (path === "/") {
        for (const file of files.keys()) options.add(base + file.slice(1));
        if (showHidden) {
          for (const folder of names.filter(name => name.startsWith("."))) {
            for (const file of listDirectory("/" + folder.slice(0, -1), false, player).names) options.add(base + folder + file);
          }
        }
      } else {
        for (const file of names) options.add(base + file);
      }
      if (!base) {
        for (const file of listDirectory("/.classified", false, player).names) options.add(file);
      }
    } else {
      const list = cmd === "ls" || cmd === "tree";
      if (cmd === "open" && player?.completedAt && path === "/") options.add(base + vaultPath.slice(1));
      if (list && !flag && !base) options.add("-a");
      for (const name of names) {
        if (list || name.endsWith("/")) options.add(base + name.replace(/\/$/, ""));
      }
      if (!base && cmd === "cd" && cwd !== "/") {
        options.add("..");
        options.add("~");
      }
    }
    return [...options].filter(value => value.startsWith(input) && value !== input).map(value => start + value);
  }
  const candidates = [
    ...(player?.completedAt ? rewardsManual.flatMap(([name]) => [name, "man " + name]) : []),
    ...commands, "ls -a", "tree -a", "split close", ...folders,
    ...themes.map(theme => "theme " + theme),
    ...commands.map(command => "man " + command),
  ];
  return candidates.filter(candidate => candidate.startsWith(prefix) && candidate !== prefix);
}

// Predict directory changes for completion only. Never execute a command while typing.
export function completionDirectory(text: string, cwd: string, player?: Progress | null) {
  const parts = commandParts(text);
  if (!parts) return cwd;
  let failed = false;
  for (const { line, operator } of parts.slice(0, -1)) {
    if (!shouldRun(operator, failed)) continue;
    const name = line.toLowerCase();
    const file = fileCommand(name, cwd, player);
    failed = !!file?.failed;
    if (name === "boot") cwd = "/";
    else if (file?.directory) cwd = file.directory;
  }
  return cwd;
}
