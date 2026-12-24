"use client";

import { useEffect, useRef, useState } from "react";
import { Columns3, Terminal, X } from "lucide-react";
import { projects } from "@/lib/projects";
import { tools } from "@/lib/skills";
import { navItems } from "@/lib/site-data";
import { scrollToSection, scrollToTop } from "@/lib/scroll-to-section";
import "./developer-tools.css";

const sections = [{ id: "home", label: "Home" }, ...navItems];
const overlayKey = "Alt + Shift + G";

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
  const [inspect, setInspect] = useState(false);
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<{ line: string; output: string }[]>([]);
  const [welcome, setWelcome] = useState(true);
  const cursor = useRef<number | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const screen = viewport.current;
    if (screen) screen.scrollTop = screen.scrollHeight;
  }, [history]);

  useEffect(() => {
    const commands = {
      help: () => console.table({
        "ping.skills()": "Explore Bikash’s tech stack",
        "ping.projects()": "Browse projects and their tools",
        "ping.secret()": `Toggle developer mode (${overlayKey})`,
        "Ctrl / Cmd + K": "Open the portfolio terminal",
        "focus": "Open Focus Mode in the terminal",
      }),
      skills: () => console.table(tools.map(([name, , use, area]) => ({ name, area, use }))),
      projects: () => console.table(projects.map(({ title, description, stack }) => ({
        title, description, stack: stack.map(tool => tool.name).join(", "),
      }))),
      secret: () => setInspect(value => !value),
    };
    const host = window as Window & { ping?: typeof commands };
    if (!("ping" in host)) host.ping = commands;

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
    window.addEventListener("keydown", shortcut);
    return () => {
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
        "clear         Clear the screen",
        "exit          Close the terminal",
        "↑ / ↓         Recall commands",
      ].join("\n");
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
      {inspect && <LayoutGrid key={String(focusMode)} close={() => setInspect(false)} />}
      <dialog id="portfolio-terminal" ref={dialog} aria-label="Portfolio terminal" data-lenis-prevent data-no-click-spark
        onClose={() => { setQuery(""); cursor.current = null; }}>
        <div className="terminal-title">
          <Terminal size={16} aria-hidden="true" /> Terminal
          <button type="button" aria-label="Close terminal" title="Close terminal (Esc)" onClick={() => dialog.current?.close()}>
            <X size={18} />
          </button>
        </div>
        <div className="terminal-screen" ref={viewport} onClick={() => {
          if (!window.getSelection()?.toString() && dialog.current?.open) dialog.current.querySelector("input")?.focus();
        }}>
          {welcome && (
            <>
              <div className="terminal-intro">Type <button type="button" onClick={() => run("help")}>help</button> for commands or <strong>cd projects</strong> to jump.</div>
              <div>{prompt} ls</div>
              {directories}
            </>
          )}
          <div role="log" aria-label="Terminal output">
            {history.map(({ line, output }, i) => (
              <div key={i}>
                <div>{prompt} {line}</div>
                {commandName(line) === "ls" ? directories : <div className="terminal-output">{output}</div>}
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
