"use client";

import { type CSSProperties, useCallback, useContext, useEffect, useEffectEvent, useRef, useState } from "react";
import { MorseGuide } from "./morse-guide";
import { HuntProgress, type MissionState } from "./hunt-trace";
import { HuntPlayers } from "./hunt-players";
import { createPortal, flushSync } from "react-dom";
import dynamic from "next/dynamic";
import { Award, Check, ChevronDown, ChevronRight, Circle, CircleCheck, Columns3, CornerDownLeft, Lock, Maximize, Minimize, Terminal, UserRound, X } from "lucide-react";
import { projects } from "@/lib/projects";
import { tools } from "@/lib/skills";
import { navItems } from "@/lib/site-data";
import { cheatCode, konami } from "@/lib/ping";
import type { HuntReply, Progress } from "@/lib/hunt-terminal";
import { scrollToSection, scrollToTop } from "@/lib/scroll-to-section";
import "./developer-tools.css";

const sections = [{ id: "home", label: "Home" }, ...navItems];
const overlayKey = "Alt + Shift + G";
const PingRunner = dynamic(() => import("./ping-runner"), { ssr: false });
const arrows: Record<string, string> = { ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→" };

const cheatSheet = {
  "Throws, powers and drop targets": [
    "Drag Ping to move. Fling sideways through the edge to open a portal.",
    "Trace two circles in the same direction for zero gravity. Trace a figure eight from the center for mini Pings.",
    "On Home, drop Ping on the sun or moon for a boost, the portrait for a photobomb, or the theme switch to change themes.",
    "Drag the dots and dashes beside Engineer onto Ping, or tap them. Ping has a secret to share.",
    "With Ping focused, press 1 on Home for a boost, 2 for zero gravity or 3 for mini Pings.",
    "Drag near skill icons to attract them. Drop gently on a skill, project, journey year or paper plane to select it.",
  ],
  "Terminal and browser console": [
    "Ctrl or Cmd + K toggles the terminal. On touchscreens, hold Ping and choose Open terminal.",
    "Drag the top handle to resize the terminal, or focus it and press ↑ or ↓.",
    "Drag the divider or use ← and → to resize the mission log. Double-click to reset.",
    "Use help for commands, ls for sections and cd projects to jump. Use ↑ and ↓ for history, clear to reset and exit to close.",
    "Use focus for the résumé and interactive to return. Print the page for the résumé layout.",
    `Use grid or ${overlayKey} to inspect the layout. Move the pointer to see component names and sizes.`,
    "In the browser console, try ping.help(), ping.skills(), ping.projects(), ping.secret() for the grid or ping.cheatsheet() for this guide.",
  ],
  "Ping Runner": [
    `Close the terminal. Press ${[...konami.toUpperCase()].join(" ")} on the page or tap Ping seven times quickly.`,
    "Tap the game or press Space, ↑ or Enter to start and jump. Jump again in midair to boost.",
    "Press D or tap Dash to slip through hazards for 0.4 seconds, even midair. Dash recharges in three seconds.",
    "Gold shields block one hit without breaking your combo. Purple magnets pull in packets for six seconds. Both expire at the end of the level.",
    "Stay low under drones. Double-jump over ice. Use Pause to take a break and Esc or × to exit.",
    "Collect cyan packets for points and blast energy. During the boss fight, each packet also fires a shot.",
    "Collect 3, 6 or 10 packets in a row for ×2, ×3 or ×5 packet points. Missing a packet or taking damage breaks the streak.",
    "Barely clear a hazard in midair for a perfect dodge. Earn one extra packet for Blast, up to once every 0.8 seconds.",
    "Press B or tap Blast to spend 15 packets, clear attacks and deal two damage. Recharge takes four seconds.",
    "Dotted lines warn of lasers. Rare pink hearts restore a life. Retrying restores your level’s starting packets.",
    "Routes shuffle each run. Jump rolling logs and lightning, watch for wind, and jump early on slippery ice.",
    "Move after a tracking missile locks on. Double-jump the energy wall. Blast breaks the Overlord’s shield.",
    "Open Collection before a run, while paused or after a run. Lifetime packets unlock skins even when you spend them on Blast.",
    "Defeat the Overlord to unlock Endless. Each stretch changes scenery and the pace increases. Your best distance stays on this browser.",
  ],
  "Spoiler · Arcade cheat": [
    `Type ${cheatCode.toUpperCase()} in the game to toggle immunity. Cyan hearts mean it’s active. Exiting the arcade resets it.`,
  ],
};

function isCheatSheet(name: string) {
  return name === "cheatsheet" || name === "secrets" || name === "?";
}

const huntCommands = new Set(["hunt", "hunt status", "missions", "memories", "whoami", "logout", "hint",
  ".classified", "cat memory.log", "cat shore.txt", "cat core.log", "ping.echo()", "listen"]);

type LoginState = "idle" | "connecting" | "waiting" | "verifying" | "verified";
const huntViews = ["missions", "leaderboard", "profile"] as const;
type HuntView = typeof huntViews[number];
const minLogWidth = 264;

function MissionLog({ progress, login, run, signIn }: {
  progress: MissionState;
  login: LoginState;
  run: (line: string) => void;
  signIn: () => void;
}) {
  const current = progress && progress !== "error" ? progress.missions.find(mission => !mission.solved) : null;
  return (
    <>
      {current?.id === 7 ? (
        <button type="button" className="mission-scene" onClick={() => run("listen")} aria-label="Listen to Ping’s last transmission">
          <span>Listen to Ping</span>
        </button>
      ) : <div className="mission-scene" aria-hidden="true" />}
      <div className="mission-details">
        <div className="mission-heading">
          <h2>Mission log</h2>
          {login === "idle" && progress && progress !== "error" && (
            <div className="mission-score" aria-live="polite">
              <span>{progress.completed}/{progress.missions.length} solved</span>
              <strong>{progress.xp} XP</strong>
            </div>
          )}
        </div>
        {login !== "idle" ? (
          <div className="mission-login" data-state={login}>
            <div role="status">
              {login === "verified" && progress && progress !== "error" ? (
                <PingMessage label="✓ Identity verified">{`Welcome back, @${progress.username}!`}</PingMessage>
              ) : (
                <PingMessage>{login === "connecting" ? "Connecting to GitHub…"
                  : login === "waiting" ? "Waiting for GitHub authorization…" : "Verifying your account…"}</PingMessage>
              )}
            </div>
            {login === "waiting" && <button type="button" onClick={signIn}>Return to GitHub <ChevronRight size={16} /></button>}
          </div>
        ) : progress === undefined ? <p role="status">Loading missions…</p>
          : progress === "error" ? (
            <p>Couldn’t load missions. <button type="button" onClick={() => run("hunt status")}>Retry</button></p>
          ) : !progress ? (
            <div>
              <p>Help Ping recover his memories. Sign in to save your progress across devices.</p>
              <button type="button" onClick={signIn}>Continue with GitHub <ChevronRight size={16} /></button>
            </div>
          ) : (
            <>
              <progress aria-label="Missions solved" value={progress.completed} max={progress.missions.length || 1} />
              {progress.missions.some(mission => mission.id === 8 && mission.solved) && (
                <button type="button" className="mission-ending" onClick={() => run("hunt")}>
                  <CircleCheck size={16} /> Ping is home · Replay ending
                </button>
              )}
              <ul>
                {progress.missions.map(mission => {
                  const Icon = mission.solved ? CircleCheck : mission === current ? Circle : Lock;
                  return (
                    <li key={mission.id} data-solved={mission.solved} aria-current={mission === current ? "step" : undefined}>
                      <Icon size={17} aria-hidden="true" />
                      <div>
                        <strong>
                          <span className="sr-only">{mission.solved ? "Solved" : mission === current ? "Current" : "Locked"} · </span>
                          {mission === current ? (
                            <button type="button" onClick={() => run("hunt")}>{mission.title} <ChevronRight size={14} /></button>
                          ) : mission.title}
                        </strong>
                        <p>{mission.difficulty} · {mission.points} XP</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="mission-foot">
                {current && <button type="button" onClick={() => run("hunt")}>Resume hunt <ChevronRight size={16} /></button>}
                {progress.completed > 0 && <button type="button" onClick={() => run("memories")}>Memories</button>}
                {!progress.missions.length && "Waiting for the first transmission."}
              </div>
            </>
          )}
      </div>
    </>
  );
}

function PingMessage({ children, label = "Ping" }: { children: string; label?: string }) {
  return (
    <div className="terminal-ping">
      <svg viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
        <path d="M7 0h2v2H7zM7 2h1v2H7zM3 4h10v1H3zM2 5h1v1H2zM13 5h1v1h-1zM1 6h1v7H1zM14 6h1v7h-1zM0 8h1v3H0zM15 8h1v3h-1zM2 13h1v1H2zM13 13h1v1h-1zM3 14h10v1H3zM5 8h1v2H5zM10 8h1v2h-1zM6 10h1v1H6zM9 10h1v1H9zM7 11h2v1H7z" />
      </svg>
      <div><strong>{label}</strong>{children}</div>
    </div>
  );
}

export function openTerminal() {
  const dialog = document.querySelector<HTMLDialogElement>("#portfolio-terminal");
  if (!dialog || dialog.open || document.querySelector("dialog[open]")) return;
  document.querySelector<HTMLElement>("#ping-tip:popover-open")?.hidePopover();
  dialog.show();
  dialog.querySelector("input")?.focus();
}

const components = {
  ".focus-resume": "FocusMode",
  "#home": "HeroSection", "#about": "AboutSection", "#skills": "SkillsSection",
  "#projects": "ProjectsSection", "#journey": "ExperienceSection", "#contact": "ContactSection",
  ".contact-layout": "ContactForm", ".contact-footer": "SiteFooter",
  "[data-site-header]": "SiteHeader", ".ping-guide": "Ping",
};

function LayoutGrid({ close }: { close: () => void }) {
  const readout = useRef<HTMLOutputElement>(null);
  useEffect(() => {
    const labels = new Map<Element, string>();
    for (const [selector, name] of Object.entries(components)) {
      const element = document.querySelector(selector);
      if (element) labels.set(element, name);
    }
    const selector = Object.keys(components).join(",");
    let x = innerWidth / 2, y = innerHeight / 2, frame = 0;
    function measure() {
      frame = 0;
      const element = document.elementFromPoint(x, y)?.closest(selector);
      if (!element || !readout.current) return;
      const rect = element.getBoundingClientRect();
      readout.current.textContent = `<${labels.get(element)} />  ${Math.round(rect.width)} × ${Math.round(rect.height)}`;
    }
    function update(event: Event) {
      if (event instanceof PointerEvent) {
        x = event.clientX;
        y = event.clientY;
      }
      if (!frame) frame = requestAnimationFrame(measure);
    }
    measure();
    const events = ["pointermove", "scroll", "resize"];
    for (const event of events) window.addEventListener(event, update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      for (const event of events) window.removeEventListener(event, update);
    };
  }, []);

  return (
    <>
      <div className="dev-grid" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => <i key={i} />)}
      </div>
      <div className="dev-readout" data-no-click-spark>
        <Columns3 size={16} aria-hidden="true" />
        <output ref={readout} aria-live="off" />
        <span>Next.js · React · TypeScript</span>
        <button type="button" onClick={close} aria-label="Exit developer mode" title={overlayKey}>
          <X size={17} />
        </button>
      </div>
    </>
  );
}

export function DeveloperTools({ focusMode, onModeChange }: { focusMode: boolean; onModeChange: (focusMode: boolean) => void }) {
  const [signal, setSignal] = useContext(MorseGuide);
  const [inspect, setInspect] = useState(false);
  const [arcade, setArcade] = useState(false);
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<(HuntReply & { line: string })[]>([]);
  const cursor = useRef<number | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const dragOffset = useRef(0);
  const [terminalHeight, setTerminalHeight] = useState(76);
  const [terminalWidth, setTerminalWidth] = useState(0);
  const [preferredLogWidth, setPreferredLogWidth] = useState<number>();
  const maxLogWidth = Math.max(minLogWidth, Math.floor(terminalWidth / 2));
  const defaultLogWidth = Math.min(448, Math.max(minLogWidth, Math.round(terminalWidth * .31)));
  const logWidth = Math.min(preferredLogWidth ?? defaultLogWidth, maxLogWidth);
  const [expanded, setExpanded] = useState(false);
  const [showLog, setShowLog] = useState(true);
  const [mobileLog, setMobileLog] = useState(false);
  const [view, setView] = useState<HuntView>("missions");
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [progress, setProgress] = useContext(HuntProgress);
  const account = useRef<HTMLDetailsElement>(null);
  const loginWindow = useRef<Window | null>(null);
  const [login, setLogin] = useState<LoginState>("idle");
  const [signingOut, setSigningOut] = useState(false);
  const [authError, setAuthError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const loading = useRef<Promise<Progress | null> | null>(null);

  const getProgress = useCallback((refresh = false) => {
    if (!refresh && loading.current) return loading.current;
    const request: Promise<Progress | null> = fetch("/api/hunt", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Hunt unavailable");
        const data = await response.json();
        const player: Progress | null = data.username ? data : null;
        if (loading.current === request) setProgress(player);
        return player;
      })
      .catch(error => {
        if (loading.current === request) setProgress("error");
        throw error;
      })
      .finally(() => { if (loading.current === request) loading.current = null; });
    loading.current = request;
    return request;
  }, [setProgress]);

  function openHuntView(next: HuntView) {
    if (account.current) account.current.open = false;
    setView(next);
    setShowLog(true);
    setMobileLog(true);
    document.getElementById("mission-log")?.scrollTo(0, 0);
  }

  async function changeVisibility() {
    if (!progress || progress === "error" || savingVisibility) return;
    setSavingVisibility(true);
    setAuthError("");
    try {
      const response = await fetch("/api/hunt/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listed: !progress.listed }),
      });
      if (response.status === 401) {
        setProgress(null);
        return;
      }
      if (!response.ok) throw new Error("Visibility update failed");
      await getProgress(true);
    } catch {
      setAuthError("Couldn’t confirm leaderboard visibility. Run hunt status to refresh.");
    } finally {
      setSavingVisibility(false);
    }
  }

  function signIn() {
    if (login === "verifying") return;
    setAuthError("");
    // Mount and measure the panel while the click can still open a popup.
    flushSync(() => openHuntView("missions"));
    const panel = document.getElementById("mission-log")!;
    panel.scrollTop = 0;
    if (loginWindow.current) {
      loginWindow.current.focus();
      return;
    }
    const rect = panel.getBoundingClientRect();
    const width = Math.min(screen.availWidth, 720, Math.max(360, Math.round(rect.width)));
    const height = Math.min(screen.availHeight, 760, Math.max(520, Math.round(rect.height)));
    const left = Math.round(window.screenX + rect.left + (rect.width - width) / 2);
    const top = Math.round(window.screenY + window.outerHeight - window.innerHeight + rect.top + (rect.height - height) / 2);
    const popup = window.open("about:blank", "_blank", `popup,width=${width},height=${height},left=${left},top=${top}`);
    if (!popup) {
      setAuthError("Allow pop-ups for this site, then try signing in again.");
      return;
    }
    popup.opener = null;
    loginWindow.current = popup;
    setLogin("connecting");
    popup.location.replace("/auth/github");
  }

  const pendingLogin = login === "connecting" || login === "waiting";
  useEffect(() => {
    if (!pendingLogin) return;
    const waiting = window.setTimeout(() => setLogin("waiting"), 600);
    // The popup only signals completion. The server verifies the session cookie.
    function finishLogin(success: boolean) {
      if (!loginWindow.current) return;
      loginWindow.current = null;
      window.clearTimeout(waiting);
      if (!success) {
        setLogin("idle");
        setAuthError("GitHub sign-in didn’t finish. Try again.");
        return;
      }
      setLogin("verifying");
      getProgress(true).then(player => {
        setLogin(player ? "verified" : "idle");
        if (!player) setAuthError("GitHub sign-in didn’t finish. Try again.");
      }).catch(() => {
        setLogin("idle");
        setAuthError("Couldn’t load your account. Try hunt status.");
      });
    }
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("hunt-auth") : null;
    if (channel) channel.onmessage = event => finishLogin(event.data === "signed-in");
    // Closing GitHub manually sends no callback. Check the session once on return.
    const closed = window.setInterval(() => {
      if (document.hasFocus() && loginWindow.current?.closed) finishLogin(true);
    }, 500);
    return () => {
      window.clearTimeout(waiting);
      window.clearInterval(closed);
      channel?.close();
    };
  }, [getProgress, pendingLogin]);

  useEffect(() => {
    if (login !== "verified") return;
    const welcome = window.setTimeout(() => setLogin("idle"), 1600);
    return () => window.clearTimeout(welcome);
  }, [login]);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setAuthError("");
    if (account.current) account.current.open = false;
    try {
      const response = await fetch("/auth/logout", { method: "POST", redirect: "error" });
      if (!response.ok) throw new Error("Sign-out failed");
      loading.current = null;
      setLogin("idle");
      setProgress(null);
    } catch {
      setAuthError("Couldn’t sign out. Try again.");
    } finally {
      setSigningOut(false);
    }
  }

  const resumeHunt = useEffectEvent(() => {
    run("hunt");
    openTerminal();
  });

  useEffect(() => {
    const { hash, pathname, search } = window.location;
    if (hash !== "#hunt") return;
    window.history.replaceState(window.history.state, "", pathname + search);
    resumeHunt();
  }, []);

  function resizeTerminal(height: number) {
    const screen = viewport.current!;
    const atBottom = screen.scrollHeight - screen.scrollTop - screen.clientHeight < 2;
    const percent = Math.max(0, Math.min(85, height * 100 / window.innerHeight));
    dialog.current!.style.height = `${percent}dvh`;
    if (atBottom) screen.scrollTop = screen.scrollHeight;
  }

  function resizeLog(width: number) {
    setPreferredLogWidth(Math.max(minLogWidth, Math.min(maxLogWidth, Math.round(width))));
  }

  useEffect(() => {
    const terminal = dialog.current!;
    function opened() {
      if (terminal.open) void getProgress().catch(() => {});
    }
    const visibility = new MutationObserver(opened);
    visibility.observe(terminal, { attributes: true, attributeFilter: ["open"] });
    opened();
    const observer = new ResizeObserver(() => {
      if (!terminal.open) return;
      setTerminalHeight(Math.round(terminal.offsetHeight * 100 / window.innerHeight));
      setTerminalWidth(terminal.clientWidth);
    });
    observer.observe(terminal);
    return () => { observer.disconnect(); visibility.disconnect(); };
  }, [getProgress]);

  const showProgress = useEffectEvent((matched: number) => {
    if (signal && typeof signal === "object" && signal.matched !== matched) setSignal({ matched });
  });

  const unlock = useEffectEvent(() => {
    if (arcade || document.querySelector("dialog[open]")) return;
    document.querySelector<HTMLElement>("#ping-tip:popover-open")?.hidePopover();
    document.querySelector<HTMLElement>("#ping-options:popover-open")?.hidePopover();
    setSignal(null);
    setInspect(false);
    setArcade(true);
    if (focusMode) onModeChange(false);
  });

  useEffect(() => {
    const screen = viewport.current;
    if (!screen) return;
    const latest = screen.querySelector<HTMLElement>('[role="log"] > :last-child');
    if (latest && (latest.querySelector(".terminal-guide") || latest.offsetHeight > screen.clientHeight)) {
      screen.scrollTop = latest.offsetTop;
    } else screen.scrollTop = screen.scrollHeight;
  }, [history, showLog, mobileLog, expanded]);

  const echo = useEffectEvent(() => {
    const briefing = progress && progress !== "error" ? progress.briefing : undefined;
    console.log(briefing?.action === "ping.echo()" ? briefing.data : "No echo on this channel. Run hunt in the portfolio terminal.");
  });

  useEffect(() => {
    const commands = {
      echo: () => echo(),
      help: () => console.table({
        "ping.echo()": "Listen for an active Lost Ping transmission",
        "ping.skills()": "Explore Bikash’s tech stack",
        "ping.projects()": "Browse projects and their tools",
        "ping.cheatsheet()": "Discover hidden interactions and shortcuts",
        "ping.secret()": `Toggle developer mode (${overlayKey})`,
        "Ctrl / Cmd + K": "Open the portfolio terminal",
        "focus": "Open Focus Mode in the terminal",
      }),
      skills: () => console.table(tools.map(([name, , use, area]) => ({ name, area, use }))),
      projects: () => console.table(projects.map(({ title, description, stack }) => ({
        title, description, stack: stack.map(tool => tool.name).join(", "),
      }))),
      secret: () => setInspect(value => !value),
      cheatsheet: () => {
        for (const [title, tips] of Object.entries(cheatSheet)) {
          console.groupCollapsed(title);
          for (const tip of tips) console.log(tip);
          console.groupEnd();
        }
      },
    };
    const host = window as Window & { ping?: typeof commands };
    if (!("ping" in host)) host.ping = commands;

    let sequence = "";
    let timeout: number | undefined;
    function resetCode() {
      window.clearTimeout(timeout);
      sequence = "";
      showProgress(0);
    }

    function checkCode(event: KeyboardEvent) {
      if (event.key === "Shift") return;
      const target = event.target;
      if (event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
        (target instanceof HTMLElement && (target.isContentEditable ||
          target.closest("input, textarea, select, [role=textbox], dialog, #ping-runner")))) {
        resetCode();
        return;
      }
      sequence += arrows[event.key] ?? event.key.toLowerCase();
      while (!konami.startsWith(sequence)) sequence = sequence.slice(1);
      window.clearTimeout(timeout);
      if (sequence && sequence !== konami) timeout = window.setTimeout(resetCode, 1500);
      showProgress(sequence.length);
      if (sequence.length >= 3) {
        event.preventDefault();
        event.stopPropagation();
      }
      if (sequence === konami) {
        sequence = "";
        unlock();
      }
    }

    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.repeat) return;
      if (event.key === "Escape" && dialog.current?.open) {
        if (account.current?.open) {
          account.current.open = false;
          account.current.querySelector("summary")?.focus();
        } else dialog.current.close();
      } else if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else openTerminal();
      } else if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && event.code === "KeyG") {
        event.preventDefault();
        commands.secret();
      }
    }
    window.addEventListener("ping:arcade", unlock);
    window.addEventListener("keydown", checkCode, true);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("ping:arcade", unlock);
      window.removeEventListener("keydown", checkCode, true);
      window.removeEventListener("keydown", shortcut);
      if (host.ping === commands) delete host.ping;
    };
  }, []);

  const commandName = (line: string) => line.trim().toLowerCase()
    .replace(/^cd\s+/, "").replace(/^\//, "").replace(/\/$/, "");

  function run(command: string) {
    const line = command.trim();
    if (!line) return;
    setMobileLog(false);
    setQuery("");
    cursor.current = null;
    if (line === "clear") {
      setHistory([]);
      return;
    }
    if (line === "exit") {
      dialog.current?.close();
      return;
    }

    const name = commandName(line).replace(/^cat \.classified\//, "cat ");
    if (name === "leaderboard" || name === "profile" || name === "badges") {
      openHuntView(name === "leaderboard" ? "leaderboard" : "profile");
      setHistory(previous => [...previous.slice(-49), { line, output: name === "leaderboard"
        ? "Public leaderboard · Select a player to see their badges."
        : "Player profile · Badges and leaderboard visibility." }]);
      return;
    }
    const submission = /^submit(?:\s+(.+))?$/i.exec(line);
    if (submission || huntCommands.has(name)) {
      setShowLog(true);
      setView("missions");
      // Keep the flag out of both the transcript and arrow-key history.
      const pending = { line: submission ? "submit" : line, masked: !!submission?.[1], output: "Reading transmission…" };
      setHistory(previous => [...previous.slice(-49), pending]);
      function finish(reply: HuntReply) {
        if (reply.auth === "login") setProgress(null);
        setHistory(previous => previous.map(entry => entry === pending ? { ...entry, ...reply } : entry));
      }
      import("@/lib/hunt-terminal")
        .then(({ runHunt }) => runHunt(submission ? "submit" : name, submission?.[1] ?? "", getProgress, focusMode))
        .then(finish)
        .catch(() => finish({ output: "Couldn’t reach the hunt. Try hunt status again." }));
      return;
    }
    const target = name === "" || name === "cd" || name === "~" || name === ".." ? "home" : name;
    const section = sections.find(item => item.id === target)
      ?? sections.find(item => item.id.includes(target));
    let output = "";
    if (name === "help") {
      output = [
        "ls            List sections",
        "cd <section>  Jump to a section, e.g. cd /projects",
        "focus         Open Focus Mode",
        "interactive   Return to the interactive portfolio",
        "grid          Toggle developer mode",
        "hunt          Open Operation Lost Ping",
        "hunt status   Check progress and XP",
        "missions      List available missions",
        "leaderboard   Browse public player rankings",
        "profile       View your stats and manage leaderboard visibility",
        "badges        View earned and locked badges",
        "memories      Read Ping’s recovered memories",
        "ping.echo()   Read the console transmission",
        "listen        Listen to Ping’s headset",
        "hint          Reveal a hint for your current mission",
        "submit <flag> Check a recovered flag",
        "whoami        Show your hunt account",
        "logout        Show the sign-out button",
        "cheatsheet    Hidden interactions, shortcuts and game cheats (also secrets or ?)",
        "clear         Clear the screen",
        "exit          Close the terminal",
        "↑ / ↓         Recall commands",
      ].join("\n");
    } else if (isCheatSheet(name)) {
      output = "Cheat sheet · Choose a topic";
    } else if (name === "focus" || name === "interactive") {
      dialog.current?.close();
      setInspect(false);
      onModeChange(name === "focus");
    } else if (name === "grid" || name === "developer mode") {
      setInspect(value => !value);
      dialog.current?.close();
    } else if (name !== "ls" && name !== "ls -a") {
      if (section) {
        dialog.current?.close();
        if (focusMode) document.getElementById("focus-" + section.id)?.scrollIntoView();
        else if (section.id === "home") scrollToTop();
        else scrollToSection(section.id);
      } else {
        output = `Unknown command or section: ${line}. Try help.`;
      }
    }
    setHistory(previous => [...previous.slice(-49), { line, output }]);
  }

  const prompt = <span className="shell-user" aria-hidden="true"><strong>bikash@portfolio</strong>:~$</span>;
  const username = progress && progress !== "error" ? progress.username : null;
  const directories = (showHidden = false) => (
    <div className="shell-directories">
      {sections.map(({ id }) => (
        <button type="button" key={id} onClick={() => run("cd " + id)}>{id}/</button>
      ))}
      {showHidden && <button type="button" onClick={() => run("cd .classified")}>.classified/</button>}
    </div>
  );

  return (
    <>
      {arcade && !focusMode && createPortal(<PingRunner onExit={() => setArcade(false)} />, document.getElementById("home")!)}
      {inspect && <LayoutGrid key={String(focusMode)} close={() => setInspect(false)} />}
      <dialog id="portfolio-terminal" ref={dialog} aria-label="Portfolio terminal" data-lenis-prevent data-no-click-spark
        data-expanded={expanded} data-split={showLog} data-mobile-log={mobileLog}
        style={{ "--log-width": `${logWidth}px` } as CSSProperties}
        onClose={() => {
          setQuery("");
          setAuthError("");
          setMobileLog(false);
          setView("missions");
          if (account.current) account.current.open = false;
          cursor.current = null;
        }}>
        <div className="terminal-title">
          <button type="button" className="terminal-tab" aria-controls="terminal-screen" title="Show terminal only" onClick={() => {
            setShowLog(false);
            setMobileLog(false);
            requestAnimationFrame(() => input.current?.focus());
          }}><Terminal size={21} strokeWidth={3} aria-hidden="true" /> Terminal</button>
          <button type="button" className="hunt-tab" aria-controls="mission-log" title="Show mission log"
            onClick={() => openHuntView("missions")}><span>Operation </span>Lost Ping</button>
          {!expanded && <div className="terminal-grip" role="separator" tabIndex={0} aria-orientation="horizontal"
            aria-label="Terminal height" aria-controls="terminal-screen" aria-valuenow={terminalHeight}
            aria-valuetext={`${terminalHeight}% of screen height`} title="Drag or use ↑ and ↓ to resize"
            onPointerDown={event => {
              if (!event.isPrimary || event.button !== 0) return;
              event.preventDefault();
              dragOffset.current = dialog.current!.offsetHeight + event.clientY;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={event => {
              if (event.isPrimary && event.currentTarget.hasPointerCapture(event.pointerId)) {
                resizeTerminal(dragOffset.current - event.clientY);
              }
            }}
            onKeyDown={event => {
              if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
              event.preventDefault();
              resizeTerminal(dialog.current!.offsetHeight + (event.key === "ArrowUp" ? 32 : -32));
            }} />}
          <div className="terminal-tools">
            {username ? (
              <details ref={account} className="terminal-account" onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
              }}>
                <summary aria-label={`Account for @${username}`}>
                  <span>@{username}</span><UserRound size={17} /><ChevronDown size={16} />
                </summary>
                <form onSubmit={event => { event.preventDefault(); void signOut(); }}>
                  <span>@{username}</span>
                  <button type="button" onClick={() => openHuntView("profile")}>My profile</button>
                  <button type="submit" disabled={signingOut || savingVisibility}>Sign out</button>
                </form>
              </details>
            ) : progress === null && <button type="button" onClick={signIn}>Sign in</button>}
            <button type="button" aria-label={expanded ? "Restore terminal" : "Maximize terminal"}
              onClick={() => setExpanded(value => !value)}>
              {expanded ? <Minimize size={18} /> : <Maximize size={18} />}
            </button>
            <button type="button" aria-label="Close terminal" title="Close terminal (Esc)" onClick={() => dialog.current?.close()}>
              <X size={18} />
            </button>
          </div>
          {authError && (
            <div className="terminal-auth-error" role="alert">
              {authError}
              <button type="button" aria-label="Dismiss" onClick={() => setAuthError("")}><X size={16} /></button>
            </div>
          )}
        </div>
        <div className="terminal-main" onClick={() => {
          if (!window.getSelection()?.toString() && dialog.current?.open) input.current?.focus();
        }}>
          <div className="terminal-screen" id="terminal-screen" ref={viewport}>
            <div className="terminal-intro">Try <button type="button" onClick={() => run("help")}>help</button> for commands or <button type="button" onClick={() => run("cheatsheet")}>cheatsheet</button> for hidden features.</div>
            <div className="terminal-command">{prompt} ls</div>
            {directories()}
            <div role="log" aria-label="Terminal output">
              {history.map(({ line, output, packets, instructions, actions, auth, reward, badge, ping, masked }, i) => (
                <div key={i}>
                  <div className="terminal-command">{prompt} {line}{masked && <span aria-label="Hidden flag"> ••••••••</span>}</div>
                  {commandName(line) === "ls" || commandName(line) === "ls -a"
                    ? directories(commandName(line) === "ls -a") : reward !== undefined ? (
                      <div className="terminal-reward"><Check size={16} strokeWidth={3.5} aria-hidden="true" />{output}<strong>+{reward} XP</strong></div>
                    ) : output && <div className="terminal-output">
                      {auth === "login" && username ? `Signed in as @${username}`
                        : auth === "logout" && progress === null ? "Signed out." : output}
                      {packets && <div className="terminal-packets">
                        {packets.map(([number, letter]) => (
                          <span key={number}><b>[{number}]</b> {letter}</span>
                        ))}
                      </div>}
                      {instructions && i === history.length - 1 && <p>{instructions}</p>}
                    </div>}
                  {badge && <button type="button" className="terminal-badge" onClick={() => run("badges")}>
                    <Award size={16} /> Badge earned · {badge}
                  </button>}
                  {ping && (reward === undefined || i === history.length - 1) && <PingMessage>{ping}</PingMessage>}
                  {actions && i === history.length - 1 && (
                    <div className="shell-directories">
                      {actions.map(action => (
                        <button type="button" key={action} onClick={() => {
                          if (action === "submit") setQuery("submit ");
                          else run(action);
                        }}>{action}</button>
                      ))}
                    </div>
                  )}
                  {auth && i === history.length - 1 && (auth === "logout" ? username : progress === null) && (
                    <div className="terminal-intro" onClick={event => event.stopPropagation()}>
                      <button type="button" disabled={signingOut} onClick={auth === "logout" ? signOut : signIn}>
                        {auth === "logout" ? "Sign out" : "Continue with GitHub"}
                      </button>
                    </div>
                  )}
                  {isCheatSheet(commandName(line)) && (
                    <div className="terminal-guide" onClick={event => event.stopPropagation()}>
                      {Object.entries(cheatSheet).map(([title, tips]) => (
                        <details key={title} onToggle={event => {
                          if (event.currentTarget.open && viewport.current) {
                            viewport.current.scrollTop = event.currentTarget.offsetTop;
                          }
                        }}>
                          <summary>{title}</summary>
                          <ul>{tips.map(tip => <li key={tip}>{tip}</li>)}</ul>
                        </details>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <form id="terminal-command" className="terminal-prompt" data-empty={!query} onSubmit={event => {
            event.preventDefault();
            run(query);
            input.current?.focus();
          }}>
            {prompt}
            <input ref={input} aria-label="Terminal command" autoComplete="off" autoCapitalize="none" autoCorrect="off"
              spellCheck={false} enterKeyHint="go" value={query} maxLength={160}
              onChange={event => { cursor.current = null; setQuery(event.target.value); }}
              onKeyDown={event => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                  event.preventDefault();
                  const index = cursor.current ?? history.length;
                  cursor.current = Math.max(0, Math.min(history.length, index + (event.key === "ArrowUp" ? -1 : 1)));
                  setQuery(history[cursor.current]?.line ?? "");
                }
              }} />
          </form>
          <div className="terminal-dock">
            <div className="terminal-quick">
              {["missions", "hint", "help"].map(command => (
                <button type="button" key={command} onClick={() => run(command)}>{command}</button>
              ))}
            </div>
            <button type="submit" form="terminal-command" aria-label="Run command"><CornerDownLeft size={19} /></button>
          </div>
        </div>
        {showLog && (
          <>
            <div className="terminal-divider" role="separator" tabIndex={0} aria-orientation="vertical"
              aria-label="Mission log width" aria-controls="mission-log" aria-valuenow={logWidth}
              aria-valuemin={minLogWidth} aria-valuemax={maxLogWidth} aria-valuetext={`${logWidth} pixels`}
              title="Drag or use ← and → to resize. Double-click to reset."
              onPointerDown={event => {
                if (!event.isPrimary || event.button !== 0) return;
                event.preventDefault();
                event.currentTarget.focus({ preventScroll: true });
                dragOffset.current = logWidth + event.clientX;
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={event => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) resizeLog(dragOffset.current - event.clientX);
              }}
              onDoubleClick={() => setPreferredLogWidth(undefined)}
              onKeyDown={event => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                event.preventDefault();
                resizeLog(logWidth + (event.key === "ArrowLeft" ? 24 : -24));
              }} />
            <aside className="mission-log" id="mission-log" aria-label="Operation Lost Ping" data-lenis-prevent>
              <nav className="hunt-views" aria-label="Hunt views">
                {huntViews.map(tab => (
                  <button type="button" key={tab} aria-pressed={view === tab} onClick={() => openHuntView(tab)}>
                    {tab}
                  </button>
                ))}
              </nav>
              {view === "missions" ? (
                <MissionLog progress={progress} login={login} signIn={signIn} run={line => {
                  run(line);
                  requestAnimationFrame(() => input.current?.focus());
                }} />
              ) : (
                <HuntPlayers key={`${view}-${username}-${progress && progress !== "error" && progress.listed}`}
                  view={view} progress={progress} signIn={signIn} openProfile={() => openHuntView("profile")}
                  changeVisibility={changeVisibility} saving={savingVisibility || signingOut} />
              )}
            </aside>
          </>
        )}
      </dialog>
    </>
  );
}
