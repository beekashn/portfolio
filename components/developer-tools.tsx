"use client";

import { useContext, useEffect, useEffectEvent, useRef, useState } from "react";
import { MorseGuide } from "./morse-guide";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { Columns3, Terminal, X } from "lucide-react";
import { projects } from "@/lib/projects";
import { tools } from "@/lib/skills";
import { navItems } from "@/lib/site-data";
import { cheatCode, konami } from "@/lib/ping";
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

function HuntAccount() {
  const [account, setAccount] = useState<{ username: string | null } | "error" | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/hunt", { signal: controller.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : "error")
      .then(setAccount)
      .catch(() => { if (!controller.signal.aborted) setAccount("error"); });
    return () => controller.abort();
  }, []);

  if (!account) return <div>Checking your session…</div>;
  if (account === "error") return <div>Couldn’t load your account. Type hunt to retry.</div>;
  return (
    <form className="terminal-intro" onClick={event => event.stopPropagation()}
      action={account.username ? "/auth/logout" : "/auth/github"} method={account.username ? "post" : "get"}>
      {account.username ? `Signed in as @${account.username} · ` : "Save your progress across devices. "}
      <button type="submit">{account.username ? "Sign out" : "Continue with GitHub"}</button>
    </form>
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
  const [history, setHistory] = useState<{ line: string; output: string }[]>([]);
  const [welcome, setWelcome] = useState(true);
  const cursor = useRef<number | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const dragOffset = useRef(0);
  const [terminalHeight, setTerminalHeight] = useState(36);

  const resumeHunt = useEffectEvent((hash: string) => {
    const message = hash === "#hunt-error" ? "GitHub sign-in didn’t finish. Try again." :
      hash === "#logout-error" ? "Sign-out failed. Try again." : "Operation Lost Ping";
    setHistory([{ line: "hunt", output: message }]);
    openTerminal();
  });

  useEffect(() => {
    const { hash, pathname, search } = window.location;
    if (!["#hunt", "#hunt-error", "#logout-error"].includes(hash)) return;
    window.history.replaceState(window.history.state, "", pathname + search);
    resumeHunt(hash);
  }, []);

  function resizeTerminal(height: number) {
    const screen = viewport.current!;
    const atBottom = screen.scrollHeight - screen.scrollTop - screen.clientHeight < 2;
    const percent = Math.max(0, Math.min(85, height * 100 / window.innerHeight));
    dialog.current!.style.height = `${percent}dvh`;
    if (atBottom) screen.scrollTop = screen.scrollHeight;
  }

  useEffect(() => {
    const terminal = dialog.current!;
    const observer = new ResizeObserver(() => {
      if (terminal.open) setTerminalHeight(Math.round(terminal.offsetHeight * 100 / window.innerHeight));
    });
    observer.observe(terminal);
    return () => observer.disconnect();
  }, []);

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
    if (latest?.querySelector(".terminal-guide")) latest.scrollIntoView({ block: "start" });
    else screen.scrollTop = screen.scrollHeight;
  }, [history]);

  useEffect(() => {
    const commands = {
      help: () => console.table({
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
        dialog.current.close();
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
    setQuery("");
    cursor.current = null;
    if (line === "clear") {
      setHistory([]);
      setWelcome(false);
      return;
    }
    if (line === "exit") {
      dialog.current?.close();
      return;
    }

    const name = commandName(line);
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
        "cheatsheet    Hidden interactions, shortcuts and game cheats (also secrets or ?)",
        "clear         Clear the screen",
        "exit          Close the terminal",
        "↑ / ↓         Recall commands",
      ].join("\n");
    } else if (name === "hunt") {
      output = "Operation Lost Ping";
    } else if (isCheatSheet(name)) {
      output = "Cheat sheet · Choose a topic";
    } else if (name === "focus" || name === "interactive") {
      dialog.current?.close();
      setInspect(false);
      onModeChange(name === "focus");
    } else if (name === "grid" || name === "developer mode") {
      setInspect(value => !value);
      dialog.current?.close();
    } else if (name !== "ls") {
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

  const prompt = <span className="shell-user" aria-hidden="true">bikash@portfolio<span>:</span><b>~</b><span>$</span></span>;
  const directories = (
    <div className="shell-directories">
      {sections.map(({ id }) => (
        <button type="button" key={id} onClick={() => run("cd " + id)}>{id}/</button>
      ))}
    </div>
  );

  return (
    <>
      {arcade && !focusMode && createPortal(<PingRunner onExit={() => setArcade(false)} />, document.getElementById("home")!)}
      {inspect && <LayoutGrid key={String(focusMode)} close={() => setInspect(false)} />}
      <dialog id="portfolio-terminal" ref={dialog} aria-label="Portfolio terminal" data-lenis-prevent data-no-click-spark
        onClose={() => { setQuery(""); cursor.current = null; }}>
        <div className="terminal-title">
          <Terminal size={16} aria-hidden="true" /> Terminal
          <div className="terminal-grip" role="separator" tabIndex={0} aria-orientation="horizontal"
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
            }} />
          <button type="button" aria-label="Close terminal" title="Close terminal (Esc)" onClick={() => dialog.current?.close()}>
            <X size={18} />
          </button>
        </div>
        <div className="terminal-screen" id="terminal-screen" ref={viewport} onClick={() => {
          if (!window.getSelection()?.toString() && dialog.current?.open) dialog.current.querySelector("input")?.focus();
        }}>
          {welcome && (
            <>
              <div className="terminal-intro">Try <button type="button" onClick={() => run("help")}>help</button> for commands or <button type="button" onClick={() => run("cheatsheet")}>cheatsheet</button> for hidden features.</div>
              <div>{prompt} ls</div>
              {directories}
            </>
          )}
          <div role="log" aria-label="Terminal output">
            {history.map(({ line, output }, i) => (
              <div key={i}>
                <div>{prompt} {line}</div>
                {commandName(line) === "ls" ? directories : <div className="terminal-output">{output}</div>}
                {commandName(line) === "hunt" && i === history.length - 1 && <HuntAccount />}
                {isCheatSheet(commandName(line)) && (
                  <div className="terminal-guide" onClick={event => event.stopPropagation()}>
                    {Object.entries(cheatSheet).map(([title, tips]) => (
                      <details key={title} onToggle={event => {
                        if (event.currentTarget.open) event.currentTarget.scrollIntoView({ block: "start" });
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
          <label className="terminal-prompt">
            {prompt}
            <input aria-label="Terminal command" autoComplete="off" autoCapitalize="none" autoCorrect="off"
              spellCheck={false} enterKeyHint="go" value={query} placeholder=" " maxLength={160}
              onChange={event => { cursor.current = null; setQuery(event.target.value); }}
              onKeyDown={event => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Enter") {
                  event.preventDefault();
                  run(query);
                } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                  event.preventDefault();
                  const index = cursor.current ?? history.length;
                  cursor.current = Math.max(0, Math.min(history.length, index + (event.key === "ArrowUp" ? -1 : 1)));
                  setQuery(history[cursor.current]?.line ?? "");
                }
              }} />
          </label>
        </div>
      </dialog>
    </>
  );
}
