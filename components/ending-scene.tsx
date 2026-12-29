import { useState } from "react";
import { endings, type EndingId } from "@/lib/ctf/endings";
import { pingSheet } from "@/lib/ping-sheets";
import "./ending-scene.css";

export function EndingScene({ id, caption, active }: { id: EndingId; caption: string; active: boolean }) {
  const [playing, setPlaying] = useState(true);
  const ending = endings.find(item => item.id === id)!;
  const twin = id === "twin";
  return (
    <figure className="ending-scene" data-playing={active && playing} style={{ color: ending.color }}>
      <header>
        <strong>{ending.name}</strong>
        {active && <button type="button" onClick={event => {
          event.stopPropagation();
          setPlaying(!playing);
        }}>{playing ? "Skip" : "Replay scene"}</button>}
      </header>
      <svg viewBox="0 0 640 164" aria-hidden="true">
        <path fill="#0c1625" d="M0 0h640v164H0z" />
        <path fill="#293d56" d="M0 96 92 32 114 48 128 42 213 105 399 106 508 41 532 61 548 57 640 91V124H0Z" />
        <path fill="#9ab3cb" d="M61 54 92 32 114 48 128 42 163 68 128 53 113 62 91 42 86 50 81 47ZM480 61 508 41 532 61 506 51 500 57 496 55Z" />
        <path fill="#121e30" d="M0 55 86 91 123 78 256 118 364 120 504 87 556 99 640 56V128H0Z" />
        <path fill="#1b3144" d="M0 124H640V164H0Z" />
        <path stroke="currentColor" opacity=".5" d="M0 124h640M20 137h78m45 6h51m33-10h40m7 19h15m6-8h42m-32-11h27m-12 24h14m31-19h78m90 6h70" />
        <g className="ending-signal" fill="currentColor">
          {id === "home" && <>
            <path d="M64 118h12v3H64zm23 0h6v3h-6zm15 0h9v3h-9zm421-9h3v13h-3z" />
            <circle cx="524" cy="106" r="3" />
            <path fill="none" stroke="currentColor" d="M518 99q-7 7 0 14m12-14q7 7 0 14m-29-20q-13 13 0 26m46-26q13 13 0 26" />
          </>}
          {id === "sacrifice" && <>
            <image href={pingSheet("wave", id)} x="420" y="49" width="50" height="50" opacity=".7" />
            <path fill="none" stroke="currentColor" strokeDasharray="3 6" d="M315 60Q360 10 421 62" />
            <rect x="387" y="41" width="22" height="14" rx="3" />
            <path stroke="#192534" strokeWidth="5" strokeDasharray="5 4" d="M391 48h14" />
          </>}
          {id === "merge" && <path stroke="currentColor" fill="none" d="M67 63Q144 -17 288 75H548M67 80Q201 151 288 75" />}
          {id === "unknown" && <>
            <path stroke="currentColor" fill="none" strokeDasharray="3 6" d="M351 78Q443 76 557 22" />
            <path d="M555 10h2v24h-2zM544 21h24v2h-24z" />
          </>}
          {twin && <>
            <path d="M263 9l3 10 10 3-10 3-3 10-3-10-10-3 10-3zm109 0 3 10 10 3-10 3-3 10-3-10-10-3 10-3z" />
            <image href={pingSheet("wave", "classic")} x="337" y="44" width="72" height="72" />
          </>}
        </g>
        <image className="ending-ping" href={pingSheet("wave", id)} x={twin ? 225 : id === "sacrifice" ? 244 : 284}
          y="44" width="72" height="72" onAnimationEnd={() => setPlaying(false)} />
      </svg>
      <figcaption>{caption}</figcaption>
      <span>{ending.finish} finish available</span>
    </figure>
  );
}
