import { useState } from "react";
import { CircleCheck, CircleX, Crosshair, FlipVertical2, Mountain, Pin, RotateCcw, Waves } from "lucide-react";
import type { MissionBrief } from "@/lib/hunt-terminal";
import { revisionDiff } from "@/lib/ctf/terminal";
import "./mission-evidence.css";

export function SubmissionResult({ title, xp, finished }: { title: string; xp?: number; finished?: boolean }) {
  const incorrect = xp === undefined;
  const Icon = incorrect ? CircleX : CircleCheck;
  return <div className="signal-result">
    <div className="signal-result-strip" data-incorrect={incorrect}>
      <Icon aria-hidden="true" />
      {incorrect ? "Incorrect flag" : finished ? "Season completed" : "Mission solved"}
      {!!xp && <strong>+{xp} XP</strong>}
    </div>
    <p>{title}{incorrect && " · Try again or request a hint."}</p>
  </div>;
}

export function MissionBriefing({ mission, task }: { mission: MissionBrief; task: string }) {
  const { number, title, difficulty, season, solved, total, xp, log, files, format } = mission;
  return <section className="signal-mission" aria-label={title}>
    <div className="signal-mission-strip">
      <strong><Crosshair aria-hidden="true" />{String(number).padStart(2, "0")} {title} <small>{difficulty}</small></strong>
      <span>{season} · {solved}/{total} · <b>{xp.toLocaleString("en-US")} XP</b></span>
    </div>
    <p>{task}</p>
    {files ? <>
      <p className="signal-source">{log}</p>
      <CaseFiles files={files} />
    </> : log && (number === 2 ? <Reflection log={log} /> :
      <pre className="signal-log" tabIndex={0}>{log}</pre>)}
    {format && <p className="signal-submit">$ <b>submit</b> BIKASH{"{" + format + "}"}</p>}
    {log && number === 1 && <RecordingNotes log={log} />}
  </section>;
}

function RecordingNotes({ log }: { log: string }) {
  const [pins, setPins] = useState<string[]>([]);
  return <details className="signal-tools" onClick={event => event.stopPropagation()}>
    <summary>Inspect recording</summary>
    <div className="signal-row">
      {log.split("\n").filter(Boolean).map(row => (
        <button type="button" key={row} aria-pressed={pins.includes(row)}
          onClick={() => setPins(old => old.includes(row) ? old.filter(item => item !== row) : [...old, row])}>
          Pin {row.split(/\s/)[0]}
        </button>
      ))}
      <button type="button" onClick={() => setPins([])}>Reset</button>
    </div>
    {pins.length > 0 && <pre>{pins.join("\n")}</pre>}
  </details>;
}

function PulsePlayer({ log }: { log: string }) {
  const [pulse, setPulse] = useState("");
  const rows = log.split("\n").filter(row => /^\S+(\s+\d){3}\s*$/.test(row));
  return <div className="signal-row">
    {rows.map(row => <button type="button" key={row} onClick={() => setPulse(row)}>Play {row.split(/\s/)[0]}</button>)}
    {pulse && <div className="signal-pulses" key={pulse} onAnimationEnd={e => {
      if (e.target === e.currentTarget.lastChild) setPulse("");
    }}>{pulse.trim().split(/\s+/).slice(1).map((n,i) => <b key={i} style={{ animationDelay: i * .65 + "s" }}>{"●".repeat(+n)}</b>)}</div>}
  </div>;
}

function BuildLog({ log }: { log: string }) {
  return <table className="signal-build" aria-label="Build log">
    <thead><tr>
      <th>Time</th><th>Package</th><th>Status</th><th>Details</th>
    </tr></thead>
    <tbody>{log.split("\n").map((line, index) => {
      const [time, name, status, ...details] = line.split(/ {2,}/);
      return <tr key={index}>
        <td>{time}</td><td>{name}</td><td>{status}</td><td>{details.join("  ")}</td>
      </tr>;
    })}</tbody>
  </table>;
}

function CameraClock({ log }: { log: string }) {
  const [adjustment, setAdjustment] = useState("0");
  const offset = Number(adjustment);
  const corrected = !Number.isInteger(offset) || Math.abs(offset) > 300
    ? "Use whole seconds between −300 and 300."
    : log.replace(/^\d\d:\d\d:\d\d/gm, time => {
        const [h, m, s] = time.split(":").map(Number);
        return new Date((h * 3600 + m * 60 + s + offset) * 1000).toISOString().slice(11, 19);
      });
  return <>
    <div className="signal-offset">
      <label>Adjust camera by <input type="number" min="-300" max="300" value={adjustment}
        onChange={e => setAdjustment(e.target.value)} /> seconds</label>
      <button type="button" onClick={() => setAdjustment("0")}>Reset</button>
    </div>
    <pre className="signal-log" tabIndex={0}>{corrected}</pre>
  </>;
}

function CaseFiles({ files }: { files: Record<string, string> }) {
  const names = Object.keys(files);
  const [selected, select] = useState(names[0]);
  const [pinned, pin] = useState("");
  const visible = pinned && pinned !== selected ? [pinned, selected] : [selected];
  return <div className="signal-tools signal-files" onClick={event => event.stopPropagation()}>
    <div className="signal-row" role="group" aria-label="Evidence files">
      {names.map(name => <button type="button" key={name} aria-pressed={name === selected}
        onClick={() => select(name)}>{name}</button>)}
    </div>
    {visible.map(name => <div key={name} className="signal-file">
      <div className="signal-file-heading">
        <strong>{name}</strong>
        <button type="button" onClick={() => pin(pinned === name ? "" : name)}>
          <Pin size={14} aria-hidden="true" />{pinned === name ? "Unpin" : "Pin"}
        </button>
      </div>
      {name === "build.log" ? <BuildLog log={files[name]} /> :
        name === "camera.log" ? <CameraClock log={files[name]} /> :
        <pre className={/^(map\.txt|history\.log|routes\.txt)$/.test(name) ? "signal-log signal-data" : "signal-log"} tabIndex={0}>{files[name]}</pre>}
      {(name === "pulses.log" || name === "playback.txt") && <PulsePlayer log={files[name]} />}
    </div>)}
    {visible.length === 2 && visible.every(name => name.endsWith(".rev")) && <div className="signal-file">
      <div className="signal-file-heading">{pinned} → {selected}</div>
      <pre className="signal-log">{revisionDiff(files[pinned], files[selected])}</pre>
    </div>}
  </div>;
}

function Reflection({ log }: { log: string }) {
  const [flipped, setFlipped] = useState(false);
  const [marks, setMarks] = useState<string[]>([]);
  const [text, setText] = useState(false);
  const rows = log.split("\n").slice(1).map(line => line.match(/[✦·]/g) ?? []);
  const size = rows.length;
  if (!size || rows.some(row => row.length !== size * 2)) return <pre className="signal-log" tabIndex={0}>{log}</pre>;
  const ridge = rows.map(row => row.slice(0, size));
  const lake = rows.map(row => row.slice(size));
  if (flipped) lake.reverse();
  function toggle(id: string) {
    setMarks(old => old.includes(id) ? old.filter(item => item !== id) : [...old, id].sort());
  }
  return <div onClick={event => event.stopPropagation()}>
    {size === 4 && <div className="signal-file-heading">
      <span>{log.split("\n")[0]}</span>
      <button type="button" onClick={() => setText(!text)}>{text ? "Grid view" : "Text view"}</button>
    </div>}
    <div className="signal-reflection" data-size={size}>
    {[ridge, lake].map((grid, side) => (
      <table key={side} aria-label={side === 0 ? "Ridge" : flipped ? "Lake flipped vertically" : "Lake"}>
        <caption>
          <span>
            {side ? <Waves aria-hidden="true" /> : <Mountain aria-hidden="true" />}
            {side ? "Lake" : "Ridge"}
            {side === 1 && <button type="button" aria-label={flipped ? "Undo lake flip" : "Flip lake vertically"}
              onClick={event => { event.stopPropagation(); setFlipped(!flipped); }}>
              {flipped ? <RotateCcw aria-hidden="true" /> : <FlipVertical2 aria-hidden="true" />}
              {flipped ? "Undo" : "Flip"}
            </button>}
          </span>
        </caption>
        <tbody>{grid.map((row, y) => <tr key={y}>
          {row.map((pixel, x) => {
            const id = String(y * size + x + 1).padStart(size === 4 ? 2 : 1, "0");
            const content = <>
              {side === 0 && <small>{id} </small>}
              <span className={text ? "signal-cell-text" : "sr-only"}>{pixel === "✦" ? "On" : "Off"}</span>
              {!text && <i aria-hidden="true" data-lit={pixel === "✦"} />}
            </>;
            return <td key={x}>{side === 0 && size === 4 ?
              <button type="button" aria-pressed={marks.includes(id)} onClick={() => toggle(id)}>{content}</button>
              : content}</td>;
          })}
        </tr>)}</tbody>
      </table>
    ))}
    </div>
    {size === 4 && <div className="signal-file-heading">
      <span>{marks.length ? "Marked · " + marks.join(" ") : "Select ridge cells to mark them"}</span>
      {marks.length > 0 && <button type="button" onClick={() => setMarks([])}>Reset</button>}
    </div>}
  </div>;
}
