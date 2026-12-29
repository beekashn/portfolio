"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { completionDirectory, completions, vaultPath, type Listing } from "@/lib/terminal-commands";
import type { HuntReply, Progress } from "@/lib/hunt-terminal";
import type { Channel } from "@/lib/ctf/terminal";
import { profile } from "@/lib/site-data";

export type TerminalEntry = HuntReply & { line: string; cwd: string; listing?: Listing; hunt?: boolean; board?: boolean };

export function historyLines(entries: TerminalEntry[]) {
  return entries.filter(({ line, masked }) => line && !masked && !/\bBIKASH\{|^submit\s|\b(?:password|token|secret|api[_-]?key)\s*[:= ]/i.test(line))
    .map(entry => entry.line);
}

function suggest(choices: string[], lines: string[]) {
  // History only ranks known completions. Never echo arbitrary past input.
  const counts = new Map<string, number>();
  for (const line of lines) {
    const key = line.toLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
    const command = key.split(" ")[0];
    if (command !== key) counts.set(command, (counts.get(command) ?? 0) + 1);
  }
  return choices.reduce((best, choice) =>
    (counts.get(choice) ?? 0) > (counts.get(best) ?? 0) ? choice : best, choices[0]);
}

type Edit = {
  text: string;
  recall?: { index: number; draft: string };
  search?: { index: number; draft: string };
  cycle?: { index: number; choices: string[]; draft: string };
};

type Layout = { login: string; split: boolean; mobileLog: boolean; expanded: boolean };

export function useShell(id: number, { login, split, mobileLog, expanded }: Layout) {
  const [showWelcome, setShowWelcome] = useState(true);
  const [cwd, setCwd] = useState("/");
  const [channel, setChannel] = useState<Channel>(null);
  const [history, setHistory] = useState<TerminalEntry[]>([]);
  const [edit, setEdit] = useState<Edit>({ text: "" });
  const input = useRef<HTMLInputElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const bootRequested = useRef(false);
  const setQuery = useCallback((text: string) => setEdit({ text }), []);
  const resetPlayer = useCallback(() => {
    setChannel(null);
    setHistory(entries => entries.filter(entry => !entry.hunt && entry.cwd !== vaultPath));
    setCwd(path => path === vaultPath ? "/" : path);
    setQuery("");
  }, [setQuery]);

  useEffect(() => {
    const screen = viewport.current;
    if (!screen) return;
    const latest = screen.querySelector<HTMLElement>('[role="log"] > :last-child');
    if (login === "idle" && latest && (latest.querySelector(".terminal-guide") || latest.offsetHeight > screen.clientHeight)) {
      screen.scrollTop = latest.offsetTop;
    } else screen.scrollTop = screen.scrollHeight;
  }, [history, split, mobileLog, expanded, login]);

  useLayoutEffect(() => {
    if (!bootRequested.current) return;
    bootRequested.current = false;
    const screen = viewport.current;
    if (!screen || !showWelcome || history.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const chip = screen.querySelector(".terminal-chip")?.animate([
      { clipPath: "inset(48% 0)", opacity: 0 },
      { clipPath: "inset(0)", opacity: 1, filter: "drop-shadow(0 0 5px var(--shell))", offset: .6 },
      { clipPath: "inset(0)", opacity: 1, filter: "drop-shadow(0 0 0 transparent)" },
    ], { duration: 460, easing: "ease-out" });
    const lines = screen.querySelectorAll(".terminal-welcome p, :scope > .terminal-command, :scope > .shell-directories button");
    const reveals = Array.from(lines, (element, index) => element.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 170, delay: 100 + Math.min(index, 4) * 80 + Math.max(0, index - 4) * 35, easing: "ease-out", fill: "backwards" },
    ));
    return () => {
      chip?.cancel();
      reveals.forEach(animation => animation.cancel());
    };
  }, [history, showWelcome]);

  return { id, cwd, setCwd, channel, setChannel, showWelcome, setShowWelcome, bootRequested, history, setHistory, edit, setEdit, setQuery, resetPlayer, input, viewport };
}

export function ShellPrompt({ cwd }: { cwd: string }) {
  return <span className="shell-user" aria-hidden="true"><strong>bikash@portfolio</strong>:~{cwd === "/" ? "" : cwd}$</span>;
}

export function TerminalWelcome({ run, showWelcome }: { run: (line: string) => void; showWelcome: boolean }) {
  return (
    <div className={showWelcome ? "terminal-welcome terminal-intro" : "terminal-intro"}>
      {showWelcome && (
        <>
          <i className="terminal-chip" aria-hidden="true" />
          <div>
            <p>Welcome! I’m <strong>{profile.name}</strong>.</p>
            <p>{profile.role} <span>· {profile.location}</span></p>
          </div>
        </>
      )}
      <p>
        Type <button type="button" onClick={() => run("help")}>help</button> for commands or{" "}
        <button type="button" onClick={() => run("cheatsheet")}>cheatsheet</button> for secrets.
      </p>
    </div>
  );
}

export function TerminalPrompt({ shell, run, player }: {
  shell: ReturnType<typeof useShell>;
  run: (line: string) => void;
  player: Progress | null;
}) {
  const { id, input, history, edit, setEdit, setQuery } = shell;
  const { text, search, cycle, recall } = edit;
  const lines = historyLines(history);
  const matches = search ? lines.filter(line => line.toLowerCase().includes(text.toLowerCase())).reverse() : [];
  const match = search && matches[search.index];
  const [atEnd, setAtEnd] = useState(true);
  const partial = text.split(/;|&&|\|\|/).pop()!.trimStart();
  const prefix = text.slice(0, text.length - partial.length);
  const cwd = prefix && !search ? completionDirectory(text, shell.cwd, player) : shell.cwd;
  const choices = cycle?.choices ?? (search ? [] : completions(partial, cwd, player)
    .filter(choice => prefix.length + choice.length <= 160));
  const suffix = !cycle && atEnd && choices.length ? suggest(choices, lines).slice(partial.length) : "";

  function findOlder() {
    if (!search) setEdit({ text: "", search: { index: 0, draft: text } });
    else if (matches.length) setEdit({ text, search: { ...search, index: (search.index + 1) % matches.length } });
  }

  function complete() {
    if (!choices.length) return false;
    const index = cycle ? (cycle.index + 1) % choices.length : 0;
    setEdit({
      text: prefix + choices[index],
      cycle: choices.length > 1 ? { choices, index, draft: cycle?.draft ?? text } : undefined,
    });
    return true;
  }

  return (
    <form id={`terminal-command-${id}`} className="terminal-prompt" data-empty={!text}
      onSubmit={event => {
        event.preventDefault();
        if (search) {
          if (match) setQuery(match);
        } else run(text);
        input.current?.focus();
      }}>
      {search ? <span className="shell-search">Ctrl + R</span> : shell.channel
        ? <span className="shell-user"><strong>Ghost Signal</strong> $</span> : <ShellPrompt cwd={shell.cwd} />}
      {suffix && <span className="terminal-ghost" aria-hidden="true" style={{ textIndent: `${text.length}ch` }}>{suffix}</span>}
      <input ref={input} aria-label={search ? "Search command history" : `Terminal command in ${shell.cwd}`}
        aria-keyshortcuts="Control+r ArrowRight" autoComplete="off" autoCapitalize="none" autoCorrect="off"
        spellCheck={false} enterKeyHint="go" value={text} maxLength={160}
        onSelect={event => setAtEnd(event.currentTarget.selectionStart === event.currentTarget.value.length)}
        onPaste={event => {
          const pasted = event.clipboardData.getData("text");
          if (search || !/[\r\n]/.test(pasted)) return;
          event.preventDefault();
          const field = event.currentTarget;
          const batch = pasted.split(/[\r\n]+/).map(line => line.trim()).filter(Boolean).join("; ");
          const remaining = field.maxLength - text.length + (field.selectionEnd! - field.selectionStart!);
          if (batch.length > remaining) {
            field.setCustomValidity(`Paste fewer commands. The prompt holds ${field.maxLength} characters.`);
            field.reportValidity();
            field.setCustomValidity("");
            return;
          }
          field.setRangeText(batch, field.selectionStart!, field.selectionEnd!, "end");
          setQuery(field.value);
        }}
        onChange={event => setEdit({
          text: event.target.value, search: search && { ...search, index: 0 },
        })}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing) return;
          const { key } = event;
          if (event.ctrlKey && !event.shiftKey && key.toLowerCase() === "r") {
            event.preventDefault();
            findOlder();
          } else if (key === "Escape" && (search || cycle)) {
            event.preventDefault();
            setQuery(search?.draft ?? cycle?.draft ?? "");
          } else if (key === "ArrowRight" && suffix && !event.shiftKey && !event.ctrlKey && !event.metaKey &&
            !event.altKey && event.currentTarget.selectionStart === text.length) {
            event.preventDefault();
            setQuery(text + suffix);
          } else if (key === "Tab" && !event.shiftKey && !search &&
            event.currentTarget.selectionStart === text.length && complete()) {
            event.preventDefault();
          } else if (key === "ArrowUp" || key === "ArrowDown") {
            event.preventDefault();
            const step = key === "ArrowUp" ? -1 : 1;
            if (search) {
              const index = Math.max(0, Math.min(matches.length - 1, search.index - step));
              setEdit({ text, search: { ...search, index } });
            } else {
              const draft = recall?.draft ?? text;
              const index = Math.max(0, Math.min(lines.length, (recall?.index ?? lines.length) + step));
              setEdit({ text: lines[index] ?? draft, recall: { index, draft } });
            }
          }
        }} />
      {search && (
        <div className="terminal-suggestions" role="status">
          {match ? <button type="button" onClick={() => setQuery(match)}>{match}</button> : "No matches"}
          <span>{match && `${search.index + 1}/${matches.length} · Enter to edit · `}Esc to cancel</span>
        </div>
      )}
      {cycle && (
        <div className="terminal-suggestions" role="status">
          <span>{cycle.index + 1}/{cycle.choices.length} · Tab to cycle · Esc to cancel</span>
          {cycle.choices.slice(Math.max(0, cycle.index - 1), cycle.index + 3).map(choice => (
            <button type="button" key={choice} aria-pressed={choice === cycle.choices[cycle.index]}
              onClick={() => setQuery(text.slice(0, -cycle.choices[cycle.index].length) + choice)}>{choice}</button>
          ))}
        </div>
      )}
    </form>
  );
}

export function Neofetch({ theme, mode }: { theme: string; mode: string }) {
  return (
    <div className="terminal-fetch">
      <pre aria-hidden="true">{[
        "       o", "       |", "   .-------.", "  / .-----. \\", " (| | ^ ^ | |)",
        "  \\ '-----' /", "   '---+---'", "     /[_]\\",
      ].join("\n")}</pre>
      <div>
        <strong>{profile.name}</strong>
        <div>{profile.role} · {profile.location}</div>
        <div>Stack  Next.js · React · TypeScript</div>
        <div>View   {mode}</div>
        <div>Theme  {theme}</div>
        <div className="terminal-swatches" aria-hidden="true"><i /><i /><i /><i /></div>
      </div>
    </div>
  );
}

