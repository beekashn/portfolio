"use client";

import { type CSSProperties, useContext, useRef, useState } from "react";
import { Award, ChartNoAxesColumn, Check, Download, Pause, Play, X } from "lucide-react";
import { PingFinish } from "@/components/hunt-trace";
import { finishName } from "@/lib/ctf/endings";
import { pingSheet } from "@/lib/ping-sheets";
import { EquipSkin } from "./vault-session";
import { notifyPing } from "@/lib/ping";
import { Badges, HuntMetrics, HuntStatsDetails, useHuntStats } from "@/components/hunt-players";
import { CertificateDownload } from "@/components/hunt-rewards";
import { badges } from "@/lib/hunt-badges";
import { planets } from "./planets";

// The paths and moving planets share the same coordinates before viewport scaling.
const tracks = [
  { rx: 128, ry: 84, period: 42 },
  { rx: 218, ry: 151, period: 42 * (218 / 128) ** 1.5 },
];
const orbitNumber = (value: number) => String(value).padStart(2, "0");

type Panel = "certificate" | "badges" | "stats" | "skin";
const reportTitle = "Mission report";
const panelTitles = { certificate: "Completion certificate", badges: "Your badges", stats: reportTitle, skin: "Ping finishes" };

export function VaultRewards({ username, xp, completedAt, memories }: {
  username: string;
  xp: number;
  completedAt: string;
  memories: { id: number; title: string; memory?: string; points: number; reply: string }[];
}) {
  const [active, setActive] = useState(5);
  const [paused, setPaused] = useState(false);
  const report = useHuntStats(memories.length);
  const current = memories[active];
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const skin = useContext(PingFinish);
  const { equip, skins } = useContext(EquipSkin)!;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function changeSkin(next: string) {
    setSaving(true);
    setError(false);
    try {
      await equip(next);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  function open(panel: Panel) {
    setError(false);
    setPanel(panel);
    dialog.current?.showModal();
  }

  return (
    <section id="rewards" className="vault-frame vault-collection" aria-labelledby="vault-title" data-paused={paused || !!panel}>
      <div className="vault-stage" id="memories">
        <div className="vault-memory" aria-live="polite" aria-atomic="true">
          <p className="vault-orbit-index">
            Orbit {orbitNumber(active + 1)} of {orbitNumber(memories.length)}
            <span>{current.points} XP</span>
          </p>
          <h2 id="vault-title">{current.title}<span className="text-signal">.</span></h2>
          <p className="vault-story">{current.memory}</p>
        </div>
        <div className="vault-system" role="group" aria-label="Choose a planet to revisit Ping’s memories">
          <svg viewBox="0 0 530 430" preserveAspectRatio="none" fill="none" stroke="var(--border-strong)" aria-hidden="true">
            <g fill="var(--primary)" stroke="none">
              <path d="M88 58q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10M454 341q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8" />
              <path d="M44 130h.1M132 36h.1M215 66h.1M322 20h.1M464 70h.1M505 167h.1M480 298h.1M384 389h.1M236 406h.1M95 354h.1M32 289h.1M133 210h.1M369 146h.1"
                stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <g className="vault-tracks">
              {tracks.map(({ rx, ry }) => (
                <ellipse key={rx} cx="265" cy="215" rx={rx} ry={ry} vectorEffect="non-scaling-stroke" />
              ))}
            </g>
          </svg>
          {memories.map(({ id, title, reply }, i) => {
            const [track, angle, diameter, color] = planets[i];
            const { rx, ry, period } = tracks[track];
            return (
              <button key={id} className="vault-stop" data-ring={id === 6 || undefined}
                aria-label={`Orbit ${orbitNumber(i + 1)}, ${title}`} title={title} aria-pressed={active === i}
                onClick={() => {
                  setActive(i);
                  notifyPing("rewards", reply);
                }}
                style={{
                  "--rx": rx, "--ry": ry, "--phase": angle + "deg", "--period": period + "s",
                  "--diameter": `calc(${diameter} * var(--unit))`, "--tone": color,
                } as CSSProperties}>
                <span className="vault-planet" />
                <span className="vault-number">{orbitNumber(i + 1)}</span>
              </button>
            );
          })}
        </div>
        <button className="vault-motion" onClick={() => setPaused(!paused)}>
          {paused ? <Play size={15} /> : <Pause size={15} />}
          {paused ? "Resume orbits" : "Pause orbits"}
        </button>
      </div>
      <div className="vault-stats vault-summary">
        {!report.stats ? <p role="status">Loading statistics…</p> : report.stats === "error" ? (
          <p role="alert">Couldn’t load statistics. <button onClick={report.refresh}>Retry</button></p>
        ) : <HuntMetrics stats={report.stats} completedAt={completedAt} />}
        <button className="vault-back" aria-haspopup="dialog" onClick={() => open("stats")}>
          <ChartNoAxesColumn size={18} /> {reportTitle}
        </button>
      </div>
      <footer className="vault-footer">
        <span>{memories.length} missions solved · {xp.toLocaleString("en-US")} XP</span>
        <button aria-haspopup="dialog" onClick={() => open("skin")}>
          {finishName(skin)} Ping · Customize
        </button>
        <button onClick={() => open("badges")}><Award size={18} /> {badges.length} badges</button>
        <button className="vault-read" onClick={() => open("certificate")}><Download /> Get certificate</button>
      </footer>
      <dialog ref={dialog} className={panel === "stats" ? "vault-stats-dialog" : undefined}
        aria-label={panel ? panelTitles[panel] : undefined}
        onClose={() => setPanel(null)}>
        <button className="vault-close" aria-label="Close" onClick={() => dialog.current?.close()}><X size={20} /></button>
        {panel === "skin" && (
          <div className="vault-skin">
            <div className="vault-skin-preview" aria-hidden="true" style={{ backgroundImage: `url("${pingSheet("wave", skin)}")` }} />
            <h3>Ping finishes</h3>
            <p role="status">{saving ? "Saving…" : finishName(skin) + " Ping equipped"}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {skins.map(id => (
                <button key={id} type="button" className="vault-read" disabled={saving}
                  aria-pressed={skin === id} onClick={() => { if (skin !== id) void changeSkin(id); }}>
                  {skin === id && <Check size={15} />}{finishName(id)}
                </button>
              ))}
            </div>
            {error && <p role="alert">Couldn’t save your skin. Check your connection and try again.</p>}
          </div>
        )}
        {panel === "stats" && (
          <div className="vault-stats">
            <HuntStatsDetails {...report} completedAt={completedAt} title={reportTitle} />
          </div>
        )}
        {panel === "badges" && <Badges completed={memories.length} />}
        {panel === "certificate" && (
          <div className="vault-rewards">
            <CertificateDownload username={username} xp={xp} completedAt={completedAt} />
          </div>
        )}
      </dialog>
    </section>
  );
}
