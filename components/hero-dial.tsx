"use client";

import type { ComponentType, CSSProperties, SVGProps } from "react";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { brandIcons } from "@/components/brand-icons";

/**
 * The hero's right side: a still instrument, not a card. A precision bezel,
 * four arcs for the stages of backend work with their tools set along the
 * curve, the core tools in sockets on an inner ring, and one needle resting
 * on the stage that leads: building with Node.js and TypeScript.
 * Every tool named comes from the skills on this page.
 *
 * Motion, all transform and opacity: the dial powers on in stages, a radar
 * sweep turns once every SWEEP seconds and pings each tool as it passes, the
 * bezel and the inner ring turn slowly against each other, and the needle
 * settles like a live gauge. It stops off screen, in hidden tabs and on the
 * pause button; under reduced motion it is drawn still.
 */

const SWEEP = 6;

const SIZE = 560;
const C = SIZE / 2;

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

type Stage = {
  id: string;
  name: string;
  tools: string;
  /** Centre of the arc in degrees; 0 is east, angles run clockwise. */
  at: number;
  icons: { name: string; icon: Icon }[];
};

const stages: Stage[] = [
  {
    id: "build",
    name: "Build",
    tools: "Node.js, TypeScript, Express",
    at: -135,
    icons: [
      { name: "Node.js", icon: brandIcons.nodejs },
      { name: "TypeScript", icon: brandIcons.typescript },
    ],
  },
  {
    id: "data",
    name: "Store",
    tools: "PostgreSQL, Redis, MongoDB",
    at: -45,
    icons: [
      { name: "PostgreSQL", icon: brandIcons.postgresql },
      { name: "Redis", icon: brandIcons.redis },
    ],
  },
  {
    id: "ship",
    name: "Ship",
    tools: "Docker, AWS, Actions, Nginx",
    at: 45,
    icons: [
      { name: "Docker", icon: brandIcons.docker },
      { name: "AWS", icon: brandIcons.aws },
    ],
  },
  {
    id: "watch",
    name: "Watch",
    tools: "Prometheus, Grafana",
    at: 135,
    icons: [
      { name: "Prometheus", icon: brandIcons.prometheus },
      { name: "Grafana", icon: brandIcons.grafana },
    ],
  },
];

const ARC_R = 200;
const TEXT_R = 224;
const SOCKET_R = 138;
const HALF_SPAN = 40;

const rad = (deg: number) => (deg * Math.PI) / 180;
const pt = (r: number, deg: number) => [C + r * Math.cos(rad(deg)), C + r * Math.sin(rad(deg))] as const;
const f = (n: number) => n.toFixed(2);

/** An arc from a to b. Clockwise for the top half; the bottom half runs back so its text stays upright. */
function arc(r: number, a: number, b: number, upright = false) {
  const [x1, y1] = pt(r, upright ? b : a);
  const [x2, y2] = pt(r, upright ? a : b);
  return `M${f(x1)},${f(y1)} A${r},${r} 0 0 ${upright ? 0 : 1} ${f(x2)},${f(y2)}`;
}

/** Letter positions along a stage's arc; mono letters, so every step is exact. */
const GLYPH = 14;
const ADVANCE = GLYPH * 0.6;
function glyphs(stage: Stage) {
  const label = `${stage.name}  ${stage.tools}`;
  const step = (ADVANCE / TEXT_R) * (180 / Math.PI);
  const bottom = stage.at > 0;
  // Top arcs read clockwise; bottom arcs read the other way so letters stay upright.
  const start = bottom ? stage.at + ((label.length - 1) * step) / 2 : stage.at - ((label.length - 1) * step) / 2;
  return Array.from(label).flatMap((char, i) => {
    if (char === " ") return [];
    const deg = bottom ? start - i * step : start + i * step;
    const [x, y] = pt(TEXT_R, deg);
    return [{ char, x, y, rotate: bottom ? deg - 90 : deg + 90, name: i < stage.name.length }];
  });
}

const ticks = Array.from({ length: 120 }, (_, i) => {
  const deg = i * 3;
  const major = i % 10 === 0;
  const [x1, y1] = pt(major ? 238 : 245, deg);
  const [x2, y2] = pt(252, deg);
  return { major, d: `M${f(x1)},${f(y1)} L${f(x2)},${f(y2)}` };
});

// Layout for the turning layers, set on the elements themselves so the dial
// holds its shape even before the stylesheet catches up.
const LAYER: CSSProperties = { position: "absolute", inset: 0, pointerEvents: "none", transformOrigin: "50% 50%" };
const LAYER_SVG: CSSProperties = { display: "block", width: "100%", height: "100%", overflow: "visible" };

const [needleX1, needleY1] = pt(84, -135);
const [needleX2, needleY2] = pt(ARC_R - 10, -135);

export function HeroDial() {
  const figureRef = useRef<HTMLElement | null>(null);
  const [motion, setMotion] = useState(false);
  const [paused, setPaused] = useState(false);
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotion(!query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // Off screen or in a hidden tab, every loop holds still.
  useEffect(() => {
    const figure = figureRef.current;
    if (!figure) return;
    let inView = true;
    const apply = () => setIdle(!inView || document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      apply();
    });
    observer.observe(figure);
    document.addEventListener("visibilitychange", apply);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", apply);
    };
  }, []);

  return (
    <figure
      ref={figureRef}
      className="dial"
      aria-labelledby="dial-caption"
      data-paused={paused || idle ? "true" : undefined}
      style={{ "--sweep": `${SWEEP}s` } as CSSProperties}
    >
      <div className="dial__face">
        {/* Every moving part is its own layer that only turns, so the browser
            rotates it on the GPU and never redraws the letters and ticks. */}
        <div className="dial__layer dial__bezel" style={LAYER} aria-hidden="true">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={LAYER_SVG} aria-hidden="true" focusable="false">
            {/* Bezel: 120 ticks, a long one every 30 degrees, turning slowly with its marker. */}
            {ticks.map((tick, i) => (
              <path key={i} d={tick.d} className={tick.major ? "dial__tick dial__tick--major" : "dial__tick"} />
            ))}
            <path d={`M${C - 6},${C - 262} L${C + 6},${C - 262} L${C},${C - 254} Z`} className="dial__marker" />
          </svg>
        </div>

        {/* The radar sweep: a fading wedge with a bright leading edge. */}
        <div className="dial__sweep" aria-hidden="true" />

        <svg className="dial__svg" viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ position: "absolute", inset: 0, ...LAYER_SVG }} aria-hidden="true" focusable="false">
          {/* The stages. */}
          {stages.map((stage, n) => (
            <path
              key={stage.id}
              d={arc(ARC_R, stage.at - HALF_SPAN, stage.at + HALF_SPAN)}
              className={`dial__arc dial__arc--${stage.id} dial__boot`}
              style={{ "--boot": n } as CSSProperties}
            />
          ))}
          {/* Labels, set one letter at a time so the curve never garbles them:
              every outline is painted first, then every letter on top. */}
          {(["halo", "ink"] as const).map((layer) => (
            <g key={layer} className={`dial__labels dial__labels--${layer}`}>
              {stages.map((stage, n) => (
                <g key={stage.id} className="dial__boot" style={{ "--boot": n + 1 } as CSSProperties}>
                  {glyphs(stage).map((g, i) => (
                    <text
                      key={i}
                      x={f(g.x)}
                      y={f(g.y)}
                      transform={`rotate(${f(g.rotate)} ${f(g.x)} ${f(g.y)})`}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={layer === "halo" ? "none" : undefined}
                      className={g.name ? `dial__glyph dial__glyph--name dial__glyph--${stage.id}` : "dial__glyph"}
                    >
                      {g.char}
                    </text>
                  ))}
                </g>
              ))}
            </g>
          ))}

          {/* Inner rings. */}
          <circle cx={C} cy={C} r={SOCKET_R} className="dial__ring" />

          {/* Sockets for the core tools. */}
          {stages.flatMap((stage) =>
            stage.icons.map((_, i) => {
              const [x, y] = pt(SOCKET_R, stage.at + (i === 0 ? -15 : 15));
              return <circle key={`${stage.id}-${i}`} cx={x} cy={y} r={25} className="dial__socket" />;
            }),
          )}

          <text x={C} y={C + 4} textAnchor="middle" className="dial__centre">
            Backend
          </text>
          <text x={C} y={C + 30} textAnchor="middle" className="dial__centre-sub">
            end to end
          </text>
        </svg>

        <div className="dial__layer dial__inner" style={LAYER} aria-hidden="true">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={LAYER_SVG} aria-hidden="true" focusable="false">
            <circle cx={C} cy={C} r={76} className="dial__ring dial__ring--dashed" />
            <circle cx={C} cy={C - 76} r={3.5} className="dial__satellite" />
            <circle cx={C} cy={C + 76} r={2.5} className="dial__satellite dial__satellite--far" />
          </svg>
        </div>

        <div className="dial__layer dial__needle-group" style={LAYER} aria-hidden="true">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={LAYER_SVG} aria-hidden="true" focusable="false">
            {/* The needle rests on the stage that leads. */}
            <path d={`M${f(needleX1)},${f(needleY1)} L${f(needleX2)},${f(needleY2)}`} className="dial__needle" />
            <circle cx={needleX2} cy={needleY2} r={5} className="dial__needle-tip" />
          </svg>
        </div>

        <ul className="dial__icons">
          {stages.flatMap((stage) =>
            stage.icons.map((tool, i) => {
              const angle = stage.at + (i === 0 ? -15 : 15);
              const [x, y] = pt(SOCKET_R, angle);
              // The sweep starts pointing up (-90 degrees): ping when its edge arrives.
              const ping = ((((angle + 90) % 360) + 360) % 360 / 360) * SWEEP;
              const Icon = tool.icon;
              return (
                <li
                  key={tool.name}
                  className={`dial__icon dial__icon--${stage.id}`}
                  style={
                    {
                      "--x": `${(x / SIZE) * 100}%`,
                      "--y": `${(y / SIZE) * 100}%`,
                      "--ping": `${ping.toFixed(2)}s`,
                    } as CSSProperties
                  }
                >
                  <Icon />
                  <span className="visually-hidden">{tool.name}</span>
                </li>
              );
            }),
          )}
        </ul>

        {/* The same reading for screen readers. */}
        <ul className="visually-hidden">
          {stages.map((stage) => (
            <li key={stage.id}>
              {stage.name}: {stage.tools}
            </li>
          ))}
        </ul>

        {motion && (
          <button
            type="button"
            className="key key--icon dial__pause"
            onClick={() => setPaused((value) => !value)}
            aria-pressed={paused}
            aria-label={paused ? "Play the dial animation" : "Pause the dial animation"}
          >
            {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </button>
        )}
      </div>

      <figcaption id="dial-caption" className="dial__caption">
        My stack, by stage of the work
      </figcaption>
    </figure>
  );
}
