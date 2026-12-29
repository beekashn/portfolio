"use client";

import { type CSSProperties, useCallback, useContext, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { MorseGuide } from "./morse-guide";
import { HuntProgress } from "./hunt-trace";
import { HuntPlayers, HuntStats } from "./hunt-players";
import { bouncePing, dragPose, spinPing, traceLoop } from "./ping-motion";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { Award, Check, ChevronDown, ChevronRight, Circle, CircleCheck, Columns3, CornerDownLeft, Lock, LockKeyholeOpen, Maximize, Minimize, Terminal, UserRound, X } from "lucide-react";
import { projects } from "@/lib/projects";
import { tools } from "@/lib/skills";
import { commandParts, fileCommand, helpText, listDirectory, manualPage, sections, shouldRun, themes, vaultPath, type Listing } from "@/lib/terminal-commands";
import { historyLines, Neofetch, ShellPrompt, TerminalPrompt, TerminalWelcome, useShell, type TerminalEntry } from "./terminal-shell";
import { cheatCode, konami, pingPreference, subscribeToPingPreferences } from "@/lib/ping";
import type { Progress } from "@/lib/hunt-terminal";
import type { Channel, SignalReply } from "@/lib/ctf/terminal";
import { scrollToSection, scrollToTop } from "@/lib/scroll-to-section";
import "./developer-tools.css";
import "./terminal-ping.css";

const overlayKey = "Alt + Shift + G";
const PingRunner = dynamic(() => import("./ping-runner"), { ssr: false });
const MissionScene = dynamic(() => import("./mission-scene"), { ssr: false });
const HuntRewards = dynamic(() => import("./hunt-rewards"), {
  ssr: false,
  loading: () => <p className="hunt-players" role="status">Loading rewards…</p>,
});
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
    "Use cd projects to explore files, ls to list them and open projects to visit the page. Use pwd for your path and cd .. to go up.",
    "Use → to accept a suggestion, history to list commands, ↑ and ↓ to recall them, clear to reset and exit to close.",
    "Chain commands with && after success or || after failure. Try cd /projects && ls.",
    "Press Tab to complete names, Ctrl + R to search history or Esc to cancel. Try man split for two prompts.",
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
  ".classified", "ping.echo()", "listen"]);

function signalCommand(name: string, channel: Channel, missingFile: boolean) {
  if (!channel) return false;
  if (["missions", "memories", "hunt status", "listen"].includes(name) || /^(submit|hint)(\s|$)/.test(name)) return true;
  if (typeof channel !== "object") return false;
  if (name.startsWith("cat ")) return missingFile;
  return ["help", "ls", "ls .classified"].includes(name) || /^(git|play|diff|grep|echo|replay)(\s|$)|^ls g\d/.test(name);
}

type LoginState = "idle" | "connecting" | "waiting" | "verifying" | "verified";
const huntViews = ["missions", "leaderboard", "profile"] as const;
type HuntView = typeof huntViews[number] | "rewards" | "stats";
const minLogWidth = 264;

function MissionLog({ progress, channel, welcome, run }: {
  progress: Progress;
  channel: Channel;
  welcome: boolean;
  run: (line: string) => void;
}) {
  if (channel) {
    const active = typeof channel === "object" ? channel : null;
    const next = channel === "receiver" ? "cat core.log" : channel === "recovered" ? "listen" : "ghost_protocol";
    return (
      <div className="mission-details">
        <div className="mission-heading">
          <h2>Ghost Signal</h2>
          {active && <div className="mission-score" aria-live="polite">
            <span>{active.solved}/{active.missions.length} solved</span>
            <strong>{active.xp} XP</strong>
          </div>}
        </div>
        {active && <ul>
          {active.missions.map(mission => {
            const locked = "locked" in mission;
            const solved = !locked && mission.solved;
            const Icon = locked ? Lock : solved ? CircleCheck : Circle;
            const number = String(mission.number).padStart(2, "0");
            return (
              <li key={number} data-solved={solved} aria-current={!locked && !solved ? "step" : undefined}>
                <Icon size={17} aria-hidden="true" />
                <div><strong><span className="sr-only">{locked ? "Locked" : solved ? "Solved" : "Current"} · </span>{number} {locked ? "Encrypted transmission" : (
                  <button type="button" onClick={() => run(solved ? "cat g" + number + ".log" : "missions")}>
                    {mission.title} <ChevronRight size={14} />
                  </button>
                )}</strong></div>
              </li>
            );
          })}
        </ul>}
        <div className="mission-foot">
          {active ? <button type="button" onClick={() => run("memories")}>Memories</button>
            : <button type="button" onClick={() => run(next)}>{next === "ghost_protocol" ? "Start or resume timed run" : next}</button>}
          <button type="button" onClick={() => run("hunt")}>Back to Lost Ping</button>
        </div>
      </div>
    );
  }
  const current = progress.missions.find(mission => !mission.solved);
  return (
    <>
      <div className="mission-scene">
        <MissionScene completed={progress.completed} golden={progress.golden} />
        {current?.id === 7 && (
          <button type="button" onClick={() => run("listen")} aria-label="Listen to Ping’s last transmission">
            <span>Listen to Ping</span>
          </button>
        )}
      </div>
      <div className="mission-details">
        <div className="mission-heading">
          <h2>Mission log</h2>
          {!welcome && (
            <div className="mission-score" aria-live="polite">
              <span>{progress.completed}/{progress.missions.length} solved</span>
              <strong>{progress.xp} XP</strong>
            </div>
          )}
        </div>
        {welcome ? (
          <div className="mission-login" role="status">
            <PingMessage label="✓ Identity verified">{`Welcome back, @${progress.username}!`}</PingMessage>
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
              {progress.completedAt && !current && <button type="button" onClick={() => run("cat core.log")}>Read core.log <ChevronRight size={16} /></button>}
              {progress.completedAt && <button type="button" onClick={() => run("vault")}><LockKeyholeOpen size={15} /> Vault</button>}
              {progress.completedAt && <button type="button" onClick={() => run("rewards")}><Award size={16} /> Rewards</button>}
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
      <svg viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true">
        <path fill="#899bb6" d="M15 4h2v4h-2zM11 21h10v3H11zM11 29h4v2h-4zM17 29h4v2h-4z" />
        <path fill="#ff772e" d="M15 1h2v1h1v2h-1v1h-2V4h-1V2h1zM3 11h2v7H3v-1H2v-5h1zM27 11h2v1h1v5h-1v1h-2z" />
        <path fill="#ffca67" d="M15 2h2v1h-2zM3 12h1v3H3zM28 12h1v3h-1z" />
        <path fill="#b5c6de" d="M9 7h14v1h2v1h1v1h1v8h-1v2h-2v1H8v-1H6v-2H5v-8h1V9h1V8h2zM10 23h12v4h-1v1H11v-1h-1zM6 24h2v4H6zM24 24h2v4h-2z" />
        <path fill="#f8fcff" d="M9 7h14v1h2v1h1v8h-2v2H8v-1H6v-8h1V8h2zM10 23h12v3H10zM6 23h2v3H6zM24 23h2v3h-2z" />
        <path fill="#101b2b" d="M10 10h12v1h2v1h1v5h-2v1H9v-1H7v-5h1v-1h2zM13 24h6v3h-6z" />
        <g fill="#46ffdb">
          <path className="ping-message-eyes" d="M10 12h2v4h-2zM20 12h2v4h-2z" />
          <path d="M14 14h1v1h2v-1h1v1h-1v1h-2v-1h-1zM14 25h4v1h-4z" />
        </g>
      </svg>
      <div><strong>{label}</strong>{children}</div>
    </div>
  );
}

const dismissLift = 20;

function TerminalPing({ drop, onDismiss }: { drop: number | null; onDismiss: (lift: number) => void }) {
  const hidden = useSyncExternalStore(subscribeToPingPreferences, () => pingPreference("hidden"), () => true);
  const [position, setPosition] = useState(70);
  const [lift, setLift] = useState<number | null>(null);
  const grab = useRef({ offsetX: 0, startX: 0, startY: 0, moved: false, trace: traceLoop(0, 0) });
  const pose = useRef<Animation | undefined>(undefined);
  const landing = useRef<Animation | undefined>(undefined);
  if (hidden) return null;

  if (drop !== null) {
    return (
      <div className="ping-ledge ping-drop" aria-hidden="true">
        <div className="ping-slip" data-left={position > 50} style={{
          left: `${position}%`, translate: `-${position}% 0`, "--release": `-${drop}px`,
        } as CSSProperties}>
          <div className="ping-perch" />
          <span>Oh no, gravity!</span>
        </div>
      </div>
    );
  }

  function moveTo(percent: number) {
    setPosition(Math.max(0, Math.min(100, percent)));
  }

  return (
    <div className="ping-ledge">
      <div className="ping-handle" role="slider" tabIndex={0} aria-label="Ping’s position on the terminal edge"
        aria-valuenow={Math.round(position)} aria-keyshortcuts="Delete"
        title="Drag or use ← and → to move. Drag up or press Delete to hide Ping until you reopen the terminal."
        data-dragging={lift !== null || undefined}
        style={{ left: `${position}%`, translate: `-${position}% ${-(lift ?? 0)}px` }}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          event.preventDefault();
          landing.current?.cancel();
          grab.current = {
            offsetX: event.clientX - event.currentTarget.getBoundingClientRect().left,
            startX: event.clientX, startY: event.clientY, moved: false,
            trace: traceLoop(event.clientX, event.clientY),
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const ping = event.currentTarget;
          if (!event.isPrimary || !ping.hasPointerCapture(event.pointerId)) return;
          const start = grab.current;
          const dy = event.clientY - start.startY;
          if (!start.moved) {
            if (Math.hypot(event.clientX - start.startX, dy) < 6) return;
            start.moved = true;
            pose.current = dragPose(ping.querySelector<HTMLElement>(".ping-perch")!);
          }
          spinPing(ping, start.trace(event.clientX, event.clientY));
          const ledge = ping.parentElement!.getBoundingClientRect();
          const travel = ledge.width - ping.offsetWidth;
          if (travel > 0) moveTo(100 * (event.clientX - ledge.left - start.offsetX) / travel);
          setLift(-dy);
        }}
        onPointerUp={event => {
          if (!event.isPrimary || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const distance = grab.current.startY - event.clientY;
          pose.current?.cancel();
          setLift(null);
          if (distance >= dismissLift) {
            onDismiss(distance);
          } else if (grab.current.moved) {
            landing.current = bouncePing(event.currentTarget.parentElement!, -distance);
          }
        }}
        onLostPointerCapture={() => {
          pose.current?.cancel();
          setLift(null);
        }}
        onKeyDown={event => {
          switch (event.key) {
            case "Delete": onDismiss(0); break;
            case "ArrowLeft": case "ArrowDown": moveTo(position - 5); break;
            case "ArrowRight": case "ArrowUp": moveTo(position + 5); break;
            case "Home": moveTo(0); break;
            case "End": moveTo(100); break;
            default: return;
          }
          event.preventDefault();
        }}>
        <div className="ping-climb"><div className="ping-perch" /></div>
        <div className="ping-legs" />
      </div>
    </div>
  );
}

export function openTerminal() {
  const dialog = document.querySelector<HTMLDialogElement>("#portfolio-terminal");
  if (!dialog || dialog.open || document.querySelector("dialog[open]")) return;
  document.querySelector<HTMLElement>("#ping-tip:popover-open")?.hidePopover();
  dialog.show();
  dialog.querySelector<HTMLInputElement>('.terminal-main[data-active="true"] input')?.focus();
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
  const [active, setActive] = useState(1);
  const [paired, setPaired] = useState(false);
  const [selectedTheme, setTheme] = useState("classic");
  const dialog = useRef<HTMLDialogElement>(null);
  const speech = useRef<SpeechSynthesisUtterance | null>(null);
  const dragOffset = useRef(0);
  const [terminalHeight, setTerminalHeight] = useState(76);
  const [terminalWidth, setTerminalWidth] = useState(0);
  const [preferredLogWidth, setPreferredLogWidth] = useState<number>();
  const maxLogWidth = Math.max(minLogWidth, Math.floor(terminalWidth / 2));
  const defaultLogWidth = Math.min(448, Math.max(minLogWidth, Math.round(terminalWidth * .31)));
  const logWidth = Math.min(preferredLogWidth ?? defaultLogWidth, maxLogWidth);
  const [expanded, setExpanded] = useState(false);
  const [pingDrop, setPingDrop] = useState<number | null>(null);
  const [showLog, setShowLog] = useState(true);
  const [mobileLog, setMobileLog] = useState(false);
  const [view, setView] = useState<HuntView>("missions");
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [progress, setProgress] = useContext(HuntProgress);
  const player = progress && progress !== "error" ? progress : null;
  const theme = selectedTheme === "sunrise" && !player?.completedAt ? "classic" : selectedTheme;
  const split = !!player && showLog;
  const lastPlayer = useRef<string | null>(player?.username ?? null);
  const account = useRef<HTMLDetailsElement>(null);
  const loginWindow = useRef<Window | null>(null);
  const [login, setLogin] = useState<LoginState>("idle");
  const [signingOut, setSigningOut] = useState(false);
  const [authError, setAuthError] = useState("");
  const layout = { login, split, mobileLog, expanded };
  const first = useShell(1, layout);
  const second = useShell(2, layout);
  const selected = active === 1 ? first : second;
  const { input, viewport } = selected;
  const resetFirst = first.resetPlayer;
  const resetSecond = second.resetPlayer;
  const loading = useRef<Promise<Progress | null> | null>(null);

  const updatePlayer = useCallback((next: Progress | null) => {
    if (lastPlayer.current && lastPlayer.current !== next?.username) {
      if (speech.current) window.speechSynthesis.cancel();
      resetFirst();
      resetSecond();
      setTheme(value => value === "sunrise" ? "classic" : value);
      setView("missions");
      setMobileLog(false);
      setLogin("idle");
    }
    lastPlayer.current = next?.username ?? null;
    setProgress(next);
  }, [setProgress, resetFirst, resetSecond]);

  const getProgress = useCallback((refresh = false, start = false) => {
    if (!refresh && !start && loading.current) return loading.current;
    const request: Promise<Progress | null> = fetch("/api/hunt", { method: start ? "POST" : "GET", cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Hunt unavailable");
        const data = await response.json();
        const player: Progress | null = data.username ? data : null;
        if (loading.current === request) updatePlayer(player);
        return player;
      })
      .catch(error => {
        if (loading.current === request) setProgress("error");
        throw error;
      })
      .finally(() => { if (loading.current === request) loading.current = null; });
    loading.current = request;
    return request;
  }, [setProgress, updatePlayer]);

  useEffect(() => {
    function refresh() {
      if (!document.hidden && lastPlayer.current) void getProgress().catch(() => {});
    }
    function restored(event: PageTransitionEvent) {
      if (event.persisted) refresh();
    }
    window.addEventListener("pageshow", restored);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("pageshow", restored);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [getProgress]);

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
        updatePlayer(null);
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
    if (loginWindow.current) {
      loginWindow.current.focus();
      return;
    }
    const rect = dialog.current!.getBoundingClientRect();
    const width = Math.min(screen.availWidth, 720, Math.max(360, logWidth));
    const height = Math.min(screen.availHeight, 760, Math.max(520, Math.round(rect.height)));
    const left = Math.round(window.screenX + rect.right - width);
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
        if (player) {
          setShowLog(true);
          setMobileLog(true);
          setView("missions");
        }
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
    if (signingOut || savingVisibility) return;
    setSigningOut(true);
    setAuthError("");
    if (account.current) account.current.open = false;
    try {
      const response = await fetch("/auth/logout", { method: "POST", redirect: "error" });
      if (!response.ok) throw new Error("Sign-out failed");
      loading.current = null;
      updatePlayer(null);
      requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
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

  const commandName = (line: string) => line.trim().toLowerCase();

  function selectPane(pane: typeof first) {
    setActive(pane.id);
    requestAnimationFrame(() => pane.input.current?.focus({ preventScroll: true }));
  }

  function closePane(pane: typeof first) {
    pane.setChannel(null);
    pane.setQuery("");
    pane.setHistory([]);
    pane.setCwd("/");
    pane.setShowWelcome(true);
    setPaired(false);
    selectPane(pane.id === 1 ? second : first);
  }

  async function run(command: string, pane = selected) {
    const parts = commandParts(command);
    if (!parts) {
      const entry = { line: "", cwd: pane.cwd, output: "Expected a command on both sides of && or ||." };
      pane.setHistory(previous => [...previous.slice(-49), entry]);
      return;
    }
    if (!parts.length) return;
    setMobileLog(false);
    pane.setQuery("");
    const accountAtStart = lastPlayer.current;
    let currentPlayer = player;
    let currentTheme = theme;
    let twoPanes = paired;
    // Batched commands can change directories and switch panes before React renders.
    const paths: Record<number, string> = { [first.id]: first.cwd, [second.id]: second.cwd };
    const channels: Record<number, Channel> = { [first.id]: first.channel, [second.id]: second.channel };

    let failed = false;
    for (const { line, operator } of parts) {
      if (!shouldRun(operator, failed)) continue;
      failed = false;
      const cwd = paths[pane.id];
      const name = commandName(line);
      const { setHistory } = pane;
      if (name === "history") {
        setHistory(previous => {
          const lines = historyLines(previous);
          const output = lines.map((item, i) => String(i + 1).padStart(2) + "  " + item).join("\n") || "No commands yet.";
          return [...previous.slice(-49), { line, cwd, output, hunt: previous.some(entry => entry.hunt) }];
        });
        continue;
      }
      if (name === "clear" || name === "boot") {
        pane.bootRequested.current = name === "boot";
        if (name === "boot") {
          channels[pane.id] = null;
          pane.setChannel(null);
          paths[pane.id] = "/";
          pane.setCwd("/");
        }
        pane.setShowWelcome(name === "boot");
        setHistory([]);
        continue;
      }
      if (name === "exit" || (twoPanes && name === "split close")) {
        if (!twoPanes) {
          dialog.current?.close();
          break;
        }
        closePane(pane);
        channels[pane.id] = null;
        paths[pane.id] = "/";
        pane = pane.id === 1 ? second : first;
        twoPanes = false;
        continue;
      }
      if (name === "split") {
        twoPanes = true;
        setPaired(true);
        pane = pane.id === 1 ? second : first;
        selectPane(pane);
        continue;
      }

      if (name === "vault" || /^open\s+(?:~?\/)?\.?vault\/?$/.test(name) ||
          (cwd === vaultPath && (name === "open" || name === "open ."))) {
        if (!currentPlayer && loading.current) currentPlayer = await loading.current.catch(() => null);
        if (currentPlayer?.completedAt) {
          window.location.assign("/vault");
          return;
        }
        failed = true;
        const entry: TerminalEntry = currentPlayer
          ? { line, cwd, hunt: true, output: "Vault locked. Recover all eight memories to enter.", actions: ["hunt", "missions"] }
          : { line, cwd, hunt: true, output: "Sign in to check Vault access.", auth: "login" };
        setHistory(previous => [...previous.slice(-49), entry]);
        continue;
      }
      if (name === "rewards") {
        const unlocked = !!currentPlayer?.completedAt;
        failed = !unlocked;
        if (unlocked) openHuntView("rewards");
        const entry: TerminalEntry = { line, cwd, hunt: true, output: unlocked
          ? "Ping’s Hero · Golden Ping, certificate and Sunrise theme unlocked. Run vault to change skins."
          : "Finish all eight missions to unlock your rewards." };
        if (!currentPlayer) {
          entry.output = "Sign in to check your rewards.";
          entry.auth = "login";
        } else if (!unlocked) entry.actions = ["hunt", "missions"];
        setHistory(previous => [...previous.slice(-49), entry]);
        continue;
      }
      if (name === "leaderboard" || name === "profile" || name === "badges" || name === "stats") {
        const board = name === "leaderboard";
        if (currentPlayer) openHuntView(name === "badges" ? "profile" : name);
        const entry: TerminalEntry = { line, cwd, hunt: true, output: board
          ? "Public leaderboard · Select a player to see their badges."
          : name === "stats" ? "Hunt statistics · Your time, attempts and mission solve rates."
          : "Player profile · Badges and leaderboard visibility." };
        if (!currentPlayer && board) entry.board = true;
        if (!currentPlayer && !board) {
          failed = true;
          entry.output = name === "stats" ? "Sign in to see hunt statistics." : "Sign in to see your profile and badges.";
          entry.auth = "login";
        }
        setHistory(previous => [...previous.slice(-49), entry]);
        continue;
      }
      const channel = channels[pane.id];
      const file = fileCommand(name, cwd, currentPlayer);
      const target = file?.mission ?? name;
      if (!currentPlayer && loading.current && (target === "cat core.log" || target === "ghost_protocol")) {
        currentPlayer = await loading.current.catch(() => null);
      }
      const useSignal = target === "ghost_protocol" ||
        (currentPlayer?.completedAt && !currentPlayer.briefing && (target === "cat core.log" || target === "listen")) ||
        signalCommand(target, channel, !!file?.failed);
      if (file?.directory) {
        paths[pane.id] = file.directory;
        pane.setCwd(file.directory);
        pane.setShowWelcome(false);
      }
      if (!useSignal && file && !file.mission) {
        failed = !!file.failed;
        const { output, listing, hunt, actions } = file;
        setHistory(previous => [...previous.slice(-49), { line, cwd, output, listing, hunt, actions }]);
        continue;
      }
      const submission = /^submit(?:\s+(.+))?$/i.exec(line);
      if (useSignal || submission || file?.mission || huntCommands.has(name)) {
        setShowLog(true);
        setView("missions");
        // Keep the flag out of both the transcript and arrow-key history.
        const echo = /^(echo\s+\S+)\s+.+/i.exec(line);
        const pending = {
          line: submission ? "submit" : echo?.[1] ?? line, cwd, hunt: true,
          masked: !!submission?.[1] || !!echo, output: "Reading transmission…",
        };
        setHistory(previous => [...previous.slice(-49), pending]);
        function finish({ channel: next, speech: text, ...reply }: SignalReply) {
          if (accountAtStart && lastPlayer.current !== accountAtStart) return;
          failed = !!reply.failed;
          if (reply.auth === "login") updatePlayer(null);
          if (next !== undefined || name === "hunt") {
            channels[pane.id] = next ?? null;
            pane.setChannel(next ?? null);
          }
          setHistory(previous => previous.map(entry => entry === pending ? { ...entry, ...reply } : entry));
          if (text && dialog.current?.open && !pingPreference("muted") && window.speechSynthesis && window.SpeechSynthesisUtterance) {
            if (speech.current) window.speechSynthesis.cancel();
            const voice = new SpeechSynthesisUtterance(text);
            voice.lang = "en-US";
            voice.onend = voice.onerror = () => { if (speech.current === voice) speech.current = null; };
            speech.current = voice;
            window.speechSynthesis.speak(voice);
          }
        }
        const response = useSignal
          ? import("@/lib/ctf/terminal").then(({ runSignal }) => runSignal(target, channel))
          : import("@/lib/hunt-terminal").then(({ runHunt }) => runHunt(submission ? "submit" : target, submission?.[1] ?? "", async (refresh, start) => {
            currentPlayer = await getProgress(refresh, start);
            return currentPlayer;
          }, focusMode, currentPlayer));
        await response.then(finish, () => finish({ failed: true, output: "Couldn’t reach the game. Try the command again." }));
        if (!dialog.current?.open || lastPlayer.current !== accountAtStart) break;
        continue;
      }
      let output = "";
      let actions: string[] | undefined;
      if (name === "help") {
        output = helpText(!!currentPlayer?.completedAt);
      } else if (name === "man" || name.startsWith("man ")) {
        ({ output, failed } = manualPage(name.slice(4).trim(), !!currentPlayer?.completedAt));
      } else if (name === "theme" || name.startsWith("theme ")) {
        const next = name.slice(6).trim();
        if (next === "sunrise" && !currentPlayer?.completedAt) {
          failed = true;
          output = "Finish Operation Lost Ping to unlock Sunrise.";
          actions = ["rewards", "hunt"];
        } else if (themes.includes(next)) {
          currentTheme = next;
          setTheme(next);
          output = `Theme changed to ${next}.`;
        } else {
          failed = !!next;
          output = `${next ? "Unknown theme. " : ""}Current theme · ${currentTheme}\nChoose a theme or type theme <name>.`;
          actions = themes.map(t => "theme " + t);
        }
      } else if (name === "split close") {
        failed = true;
        output = "Only one pane is open. Use split to open a second pane.";
      } else if (name === "neofetch") {
        output = "";
      } else if (isCheatSheet(name)) {
        output = "Cheat sheet · Choose a topic";
      } else if (name === "focus" || name === "interactive") {
        dialog.current?.close();
        setInspect(false);
        onModeChange(name === "focus");
      } else if (name === "grid" || name === "developer mode") {
        setInspect(value => !value);
        dialog.current?.close();
      } else {
        const destination = name.replace(/^open(?:\s+|$)/, "");
        const target = (!destination || destination === "." ? cwd : destination)
          .replace(/^~?\//, "").replace(/\/$/, "");
        const section = sections.find(item => item.id === (target === "~" || !target ? "home" : target))
          ?? sections.find(item => item.id.includes(target));
        if (section) {
          dialog.current?.close();
          if (focusMode) document.getElementById("focus-" + section.id)?.scrollIntoView();
          else if (section.id === "home") scrollToTop();
          else scrollToSection(section.id);
        } else {
          failed = true;
          output = `Unknown command or section: ${line}. Try help.`;
        }
      }
      const hunt = !!currentPlayer?.completedAt && (name === "help" || name === "man vault" || name === "man ghost_protocol");
      setHistory(previous => [...previous.slice(-49), { line, cwd, output, actions, hunt }]);
      if (!dialog.current?.open) break;
    }
  }

  const username = player?.username;

  function renderPane(pane: typeof first) {
    const { input, viewport, history, setQuery } = pane;
    const send = (line: string) => run(line, pane);
    const directories = ({ path, names }: Listing) => (
      <div className="shell-directories">
        {names.map(name => {
          const folder = name.endsWith("/");
          const base = path === pane.cwd ? "" : path === "/" ? "/" : path + "/";
          const command = folder ? "cd " + base + name.slice(0, -1) : "cat " + base + name;
          return <button type="button" key={name} onClick={() => send(command)}>{name}</button>;
        })}
      </div>
    );

    return (
      <div className="terminal-main" key={pane.id} data-active={active === pane.id}
        role="region" aria-label={`Terminal pane ${pane.id}`} onFocusCapture={() => setActive(pane.id)}
        onClick={() => {
          if (!window.getSelection()?.toString() && dialog.current?.open) input.current?.focus();
        }}>
        <div className="terminal-screen" id={`terminal-screen-${pane.id}`} ref={viewport}>
          <TerminalWelcome run={send} showWelcome={pane.showWelcome} />
          {pane.showWelcome && (
            <>
              <div className="terminal-command"><ShellPrompt cwd="/" /> ls</div>
              {directories(listDirectory("/"))}
            </>
          )}
          <div role="log" aria-label="Terminal output">
            {history.map(({ line, cwd, listing, output, packets, instructions, actions, auth, reward, badge, ping, masked, board }, i) => (
              <div key={i}>
                <div className="terminal-command"><ShellPrompt cwd={cwd} /> {line}{masked && <span aria-label="Hidden flag"> ••••••••</span>}</div>
                {commandName(line) === "neofetch" ? <Neofetch theme={theme} mode={focusMode ? "Focus" : "Interactive"} />
                  : listing ? directories(listing) : reward !== undefined ? (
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
                {badge && <button type="button" className="terminal-badge" onClick={() => send("badges")}>
                  <Award size={16} /> Badge earned · {badge}
                </button>}
                {ping && (reward === undefined || i === history.length - 1) && <PingMessage>{ping}</PingMessage>}
                {board && !player && i === history.length - 1 && (
                  <div className="terminal-board" onClick={event => event.stopPropagation()}>
                    <HuntPlayers view="leaderboard" progress={null} openProfile={signIn} />
                  </div>
                )}
                {actions && i === history.length - 1 && (
                  <div className="shell-directories">
                    {actions.map(action => (
                      <button type="button" key={action} onClick={() => {
                        if (action === "submit") setQuery("submit ");
                        else send(action);
                      }}>{action}</button>
                    ))}
                  </div>
                )}
                {auth && login === "idle" && i === history.length - 1 && (auth === "logout" ? username : !player) && (
                  <div className="terminal-intro" onClick={event => event.stopPropagation()}>
                    <button type="button" disabled={signingOut || savingVisibility} onClick={auth === "logout" ? signOut : signIn}>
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
          {active === pane.id && !player && (pendingLogin || login === "verifying") && (
            <div className="mission-login terminal-intro" role="status">
              <PingMessage>{login === "connecting" ? "Connecting to GitHub…"
                : login === "waiting" ? "Waiting for GitHub authorization…" : "Verifying your account…"}</PingMessage>
              {login === "waiting" && <button type="button" onClick={signIn}>Return to GitHub</button>}
            </div>
          )}
        </div>
        <TerminalPrompt shell={pane} run={send} player={player} />
        <div className="terminal-dock">
          <div className="terminal-quick">
            {(player ? ["missions", "hint", "help"] : ["ls", "help", "cheatsheet", "hunt"]).map(command => (
              <button type="button" key={command} onClick={() => send(command)}>{command}</button>
            ))}
          </div>
          <button type="submit" form={`terminal-command-${pane.id}`} aria-label="Run command"><CornerDownLeft size={19} /></button>
        </div>
      </div>
    );
  }

  return (
    <>
      {arcade && !focusMode && createPortal(<PingRunner onExit={() => setArcade(false)} />, document.getElementById("home")!)}
      {inspect && <LayoutGrid key={String(focusMode)} close={() => setInspect(false)} />}
      <dialog id="portfolio-terminal" ref={dialog} aria-label="Portfolio terminal" data-lenis-prevent data-no-click-spark
        data-expanded={expanded} data-split={split} data-mobile-log={split && mobileLog} data-theme={theme}
        data-golden={player?.golden || undefined}
        style={{ "--log-width": `${logWidth}px` } as CSSProperties}
        onClose={() => {
          if (speech.current) window.speechSynthesis.cancel();
          setPingDrop(null);
          first.setQuery("");
          second.setQuery("");
          setAuthError("");
          setMobileLog(false);
          setView("missions");
          if (account.current) account.current.open = false;
        }}>
        <TerminalPing drop={pingDrop} onDismiss={lift => {
          setPingDrop(lift);
          input.current?.focus({ preventScroll: true });
        }} />
        <div className="terminal-title">
          <button type="button" className="terminal-tab" aria-controls="terminal-screen" title="Show terminal only" onClick={() => {
            setShowLog(false);
            setMobileLog(false);
            requestAnimationFrame(() => input.current?.focus());
          }}><Terminal size={21} strokeWidth={3} aria-hidden="true" /> Terminal</button>
          {player && (
            <button type="button" className="hunt-tab" aria-controls="mission-log" title="Show mission log"
              onClick={() => openHuntView("missions")}><span>Operation </span>{selected.channel ? "Ghost Signal" : "Lost Ping"}</button>
          )}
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
            ) : progress === "error" ? (
              <button type="button" onClick={() => run("hunt status")}>Retry</button>
            ) : progress === null && (
              <button type="button" disabled={login === "verifying"} onClick={signIn}>
                {pendingLogin ? "GitHub" : "Sign in"}
              </button>
            )}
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
        <div className="terminal-panes" id="terminal-screen" data-paired={paired}>
          {paired && (
            <div className="terminal-switcher">
              {[first, second].map(pane => (
                <div key={pane.id} data-active={active === pane.id}>
                  <button type="button" aria-pressed={active === pane.id} aria-controls={`terminal-screen-${pane.id}`}
                    onClick={() => selectPane(pane)}>Shell {pane.id}</button>
                  <button type="button" aria-label={`Close shell ${pane.id}`} onClick={() => closePane(pane)}>
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {(paired ? [first, second] : [selected]).map(renderPane)}
        </div>
        {split && player && (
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
            <aside className="mission-log" id="mission-log" aria-label={selected.channel ? "Operation Ghost Signal" : "Operation Lost Ping"} data-lenis-prevent>
              <nav className="hunt-views" aria-label="Hunt views">
                {huntViews.map(tab => (
                  <button type="button" key={tab} aria-pressed={view === tab || ((view === "rewards" || view === "stats") && tab === "profile")} onClick={() => openHuntView(tab)}>
                    {tab}
                  </button>
                ))}
              </nav>
              {view === "missions" ? (
                <MissionLog progress={player} channel={selected.channel} welcome={login === "verified"} run={line => {
                  run(line);
                  if (line !== "rewards") requestAnimationFrame(() => input.current?.focus());
                }} />
              ) : view === "stats" ? (
                <HuntStats key={player.username} player={player} back={() => openHuntView("profile")} />
              ) : view === "rewards" && player.completedAt ? (
                <HuntRewards key={player.username} player={player} completedAt={player.completedAt}
                  sunrise={theme === "sunrise"} toggleTheme={() => setTheme(theme === "sunrise" ? "classic" : "sunrise")}
                  back={() => openHuntView("profile")} />
              ) : (
                <HuntPlayers key={`${view}-${username}-${player.listed}`}
                  view={view === "rewards" ? "profile" : view} progress={player} openProfile={() => openHuntView("profile")}
                  openRewards={() => openHuntView("rewards")}
                  openStats={() => openHuntView("stats")}
                  changeVisibility={changeVisibility} saving={savingVisibility || signingOut} />
              )}
            </aside>
          </>
        )}
      </dialog>
    </>
  );
}
