import { useEffect, useState } from "react";
import { AudioLines, ChevronRight, CircleCheck, Crosshair, Lock, Radio, Timer } from "lucide-react";
import type { Channel } from "@/lib/ctf/terminal";
import type { Progress } from "@/lib/hunt-terminal";

const numberLabel = (value: number) => String(value).padStart(2, "0");
type SignalRun = Exclude<Channel, string | null>;

function RunTime({ run }: { run: SignalRun }) {
  const [elapsed, setElapsed] = useState(run.seconds);
  useEffect(() => {
    if (run.completedAt) return;
    const tick = () => setElapsed(run.seconds + Math.max(0, Math.floor((Date.now() - run.receivedAt) / 1000)));
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [run]);
  return <span>
    <Timer size={15} aria-hidden="true" />
    <span className="sr-only">{run.completedAt ? "Clear time" : "Elapsed time"}</span>
    {[Math.floor(elapsed / 3600), Math.floor(elapsed / 60) % 60, elapsed % 60].map(numberLabel).join(":")}
  </span>;
}

export function MissionTimeline({ progress, channel, tune, run }: {
  progress: Progress;
  channel: Channel;
  tune: (channel: Channel) => void;
  run: (line: string) => void;
}) {
  const [folded, setFolded] = useState<number>();
  const [preview, setPreview] = useState<Channel | "error">();
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!progress.completedAt || channel) return;
    let cancelled = false;
    import("@/lib/ctf/terminal").then(({ previewSignal }) => previewSignal(progress.username))
      .then(value => { if (!cancelled) setPreview(value); })
      .catch(() => { if (!cancelled) setPreview("error"); });
    return () => { cancelled = true; };
  }, [progress.completedAt, progress.username, channel, retry]);

  const signal = channel ?? preview;
  const campaign = typeof signal === "object" ? signal : null;
  const active = channel ? 2 : 1;
  const next = signal === "ready" ? "ghost_protocol" : signal === "recovered" ? "listen" : "cat core.log";
  const seasons = [{
    id: 1, name: "Lost Ping", xp: progress.xp, completed: !!progress.completedAt && !progress.replay,
    status: progress.completed + "/" + progress.missions.length,
  }];
  if (progress.completedAt && signal !== null) {
    seasons.push({
      id: 2, name: "Ghost Signal", xp: campaign?.xp ?? 0, completed: !!campaign?.completedAt,
      status: signal === undefined ? "Loading…" : signal === "error" ? "Retry" :
        campaign ? campaign.solved + "/" + campaign.missions.length : signal === "ready" ? "Ready" : "New signal",
    });
    if (campaign?.originalCompletedAt) {
      seasons.push({ id: 3, name: "Season 3", xp: 0, completed: false, status: "Upcoming" });
    }
  }

  function selectSeason(id: number) {
    if (id === 2 && signal === "error") {
      setPreview(undefined);
      setRetry(value => value + 1);
      return;
    }
    if (id === active) {
      setFolded(folded === id ? undefined : id);
      return;
    }
    setFolded(undefined);
    if (id === 1) {
      setPreview(channel);
      tune(null);
    } else if (signal && signal !== "error") tune(signal);
  }

  const missions: Progress["missions"] = !channel ? progress.missions : campaign?.missions.map(m =>
    "locked" in m ? { id: m.number, title: "Encrypted transmission", difficulty: "", points: 0, solved: false }
      : { id: m.number, title: m.title, difficulty: m.difficulty, points: m.xp, solved: m.solved }
  ) ?? [];
  const current = missions.find(m => !m.solved);
  return <div className="mission-details">
    {seasons.map(({ id, name, xp, status, completed }) => {
      const expanded = active === id && folded !== id;
      const locked = id === 3;
      return <section className="hunt-season" key={id}>
        <h2>
          <button type="button" className="season-toggle" disabled={locked || (id === 2 && signal === undefined)}
            aria-expanded={locked ? undefined : expanded} onClick={() => selectSeason(id)}>
            <span className="season-name">
              <span className="season-number">{numberLabel(id)}</span> {name}
              {expanded && <small> / {xp.toLocaleString("en-US")} XP</small>}
            </span>
            <span className="season-status">
              {completed ? <>Completed<span className="season-count"> · {status}</span></> :
                <>{(id === 2 ? campaign?.replay : progress.replay) && <span>Replay </span>}{status}</>}
            </span>
            {locked ? <Lock size={16} aria-label="Locked" /> : <ChevronRight size={16} aria-hidden="true" />}
          </button>
        </h2>
        {expanded && <>
          {channel && !campaign && (
            <button type="button" className="season-action" onClick={() => run(next)}>
              <Radio size={16} aria-hidden="true" />
              <span>{next === "ghost_protocol" ? "Start timed run" : next === "listen" ? "Listen to the signal" : "Investigate the signal"}
                <small>{next}{next === "ghost_protocol" && " · Time includes breaks"}</small>
              </span>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          )}
          <ol className="season-missions">
            {missions.map(m => {
              const isCurrent = m === current;
              const Icon = m.solved ? CircleCheck : isCurrent ? Crosshair : Lock;
              const number = numberLabel(m.id);
              const row = <>
                <Icon size={14} aria-hidden="true" />
                <span className="sr-only">{m.solved ? "Solved" : isCurrent ? "Current" : "Locked"} </span>
                <span className="mission-id">{number}</span>
                <span className="mission-name" title={m.title}>{m.title}
                  {isCurrent && <small> · {m.difficulty}</small>}
                </span>
                {(m.solved || isCurrent) && !(channel ? campaign?.replay : progress.replay) && <span className="mission-xp">{m.points} XP</span>}
                {isCurrent && <ChevronRight size={15} aria-hidden="true" />}
              </>;
              return <li key={number} data-solved={m.solved} aria-current={isCurrent ? "step" : undefined}>
                {isCurrent || (channel && m.solved) ?
                  <button type="button" className="mission-line"
                    onClick={() => run(!channel ? "hunt" : isCurrent ? "missions" : "cat g" + number + ".log")}>
                    {row}
                  </button> :
                  m.solved && m.memory ? <details>
                    <summary className="mission-line">{row}</summary>
                    <p>{m.memory}</p>
                  </details> :
                  <div className="mission-line mission-locked">{row}</div>}
              </li>;
            })}
          </ol>
          {!channel && progress.briefing?.action === "listen" && (
            <button type="button" className="season-action" onClick={() => run("listen")}>
              <AudioLines size={16} aria-hidden="true" />Listen to Ping<ChevronRight size={15} aria-hidden="true" />
            </button>
          )}
          {channel && campaign?.originalCompletedAt && <button type="button" className="season-action" onClick={() => run("endings")}>
            <Radio size={16} aria-hidden="true" />The Ninth Memory<ChevronRight size={15} aria-hidden="true" />
          </button>}
          {(channel ? campaign?.originalCompletedAt : progress.completedAt) && <button type="button" className="season-action" onClick={() => run("replay")}>
            <Timer size={16} aria-hidden="true" />Replay options<ChevronRight size={15} aria-hidden="true" />
          </button>}
          {channel && campaign && <div className="season-stats">
            <button type="button" onClick={() => run("memories")}><AudioLines size={15} aria-hidden="true" />
              Echoes {campaign.missions.filter(m => "recovered" in m && m.recovered).length}/{missions.length}</button>
            <RunTime key={campaign.receivedAt} run={campaign} />
          </div>}
        </>}
      </section>;
    })}
  </div>;
}
