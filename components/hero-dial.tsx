"use client";

import type { ComponentType, CSSProperties, SVGProps } from "react";
import { useEffect, useRef, useState } from "react";
import { brandIcons } from "@/components/brand-icons";


const SWEEP = 6;

const SIZE = 560;
const C = SIZE / 2;

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

type Stage = {
  id: string;
  name: string;
  tools: string;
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

function arc(r: number, a: number, b: number, upright = false) {
  const [x1, y1] = pt(r, upright ? b : a);
  const [x2, y2] = pt(r, upright ? a : b);
  return `M${f(x1)},${f(y1)} A${r},${r} 0 0 ${upright ? 0 : 1} ${f(x2)},${f(y2)}`;
}

const GLYPH = 14;
const ADVANCE = GLYPH * 0.6;
function glyphs(stage: Stage) {
  const label = `${stage.name}  ${stage.tools}`;
  const step = (ADVANCE / TEXT_R) * (180 / Math.PI);
  const bottom = stage.at > 0;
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

const LAYER: CSSProperties = { position: "absolute", inset: 0, pointerEvents: "none", transformOrigin: "50% 50%" };
const LAYER_SVG: CSSProperties = { display: "block", width: "100%", height: "100%", overflow: "visible" };

const [needleX1, needleY1] = pt(84, -135);
const [needleX2, needleY2] = pt(ARC_R - 10, -135);

export function HeroDial() {
  const figureRef = useRef<HTMLElement | null>(null);
  const [idle, setIdle] = useState(false);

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
      className="@container m-0 w-[calc(100%+32px)] max-w-100 justify-self-center sm:w-full sm:max-w-130 min-[60.001rem]:max-w-none min-[60.001rem]:w-[min(100%,calc(100svh-var(--header-h)-2*var(--hero-pad)-40px))] min-[60.001rem]:justify-self-end data-[paused=true]:**:[animation-play-state:paused] data-[paused=true]:[&_*::before]:[animation-play-state:paused] data-[paused=true]:[&_*::after]:[animation-play-state:paused]"
      aria-labelledby="dial-caption"
      data-paused={idle ? "true" : undefined}
      style={{ "--sweep": `${SWEEP}s` } as CSSProperties}
    >
      <div className="relative aspect-square">
        <div className="pointer-events-none absolute inset-0 origin-center motion-safe:will-change-transform motion-safe:animate-dial-turn [&_svg]:block [&_svg]:size-full [&_svg]:overflow-visible" style={LAYER} aria-hidden="true">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={LAYER_SVG} aria-hidden="true" focusable="false">
            {ticks.map((tick, i) => (
              <path key={i} d={tick.d} className={tick.major ? "stroke-subtle stroke-1.5" : "stroke-border-strong stroke-1"} />
            ))}
            <path d={`M${C - 6},${C - 262} L${C + 6},${C - 262} L${C},${C - 254} Z`} className="fill-signal" />
          </svg>
        </div>

        <div className="pointer-events-none absolute inset-[14.3%] rounded-full bg-[conic-gradient(from_0deg,transparent_0deg_290deg,color-mix(in_oklab,var(--signal)_26%,transparent)_360deg)] opacity-0 after:absolute after:top-0 after:left-[calc(50%-1px)] after:h-1/2 after:w-0.5 after:bg-linear-to-t after:from-transparent after:to-signal after:content-[''] motion-safe:opacity-100 motion-safe:will-change-transform motion-safe:animate-[dial-turn_var(--sweep)_linear_infinite,dial-fade_900ms_var(--ease-out)_900ms_both]" aria-hidden="true" />

        <svg className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ position: "absolute", inset: 0, ...LAYER_SVG }} aria-hidden="true" focusable="false">
          {stages.map((stage, n) => (
            <path
              key={stage.id}
              d={arc(ARC_R, stage.at - HALF_SPAN, stage.at + HALF_SPAN)}
              className={`origin-center fill-none stroke-8 transform-view motion-safe:[animation:dial-boot_700ms_var(--ease-out)_both] motion-safe:[animation-delay:calc(200ms+var(--boot,0)*140ms)] ${stage.id === "build" ? "stroke-signal" : stage.id === "watch" ? "stroke-muted-foreground [stroke-dasharray:3_5]" : stage.id === "ship" ? "stroke-system [stroke-dasharray:14_6]" : "stroke-system"}`}
              style={{ "--boot": n } as CSSProperties}
            />
          ))}
          {(["halo", "ink"] as const).map((layer) => (
            <g key={layer} className={layer === "halo" ? "[&_text]:fill-none [&_text]:stroke-background [&_text]:stroke-5 [&_text]:[stroke-linejoin:round]" : undefined}>
              {stages.map((stage, n) => (
                <g key={stage.id} className="origin-center transform-view motion-safe:[animation:dial-boot_700ms_var(--ease-out)_both] motion-safe:[animation-delay:calc(200ms+var(--boot,0)*140ms)]" style={{ "--boot": n + 1 } as CSSProperties}>
                  {glyphs(stage).map((g, i) => (
                    <text
                      key={i}
                      x={f(g.x)}
                      y={f(g.y)}
                      transform={`rotate(${f(g.rotate)} ${f(g.x)} ${f(g.y)})`}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={layer === "halo" ? "none" : undefined}
                      className={`fill-foreground font-(family-name:--font-code) text-sm font-medium ${g.name ? "font-semibold" : ""} ${g.name && stage.id === "build" ? "fill-signal-foreground" : ""}`}
                    >
                      {g.char}
                    </text>
                  ))}
                </g>
              ))}
            </g>
          ))}

          <circle cx={C} cy={C} r={SOCKET_R} className="fill-none stroke-border-strong stroke-1" />

          {stages.flatMap((stage) =>
            stage.icons.map((_, i) => {
              const [x, y] = pt(SOCKET_R, stage.at + (i === 0 ? -15 : 15));
              return <circle key={`${stage.id}-${i}`} cx={x} cy={y} r={25} className="origin-center fill-background stroke-border-strong stroke-1 transform-view motion-safe:animate-[dial-boot_600ms_var(--ease-out)_700ms_both]" />;
            }),
          )}

          <text x={C} y={C + 4} textAnchor="middle" className="fill-foreground font-(family-name:--font-display) text-[28px] font-semibold tracking-[-.02em]">
            Backend
          </text>
          <text x={C} y={C + 30} textAnchor="middle" className="fill-muted-foreground font-(family-name:--font-body) text-sm">
            end to end
          </text>
        </svg>

        <div className="pointer-events-none absolute inset-0 origin-center motion-safe:will-change-transform motion-safe:animate-[dial-turn_36s_linear_infinite_reverse] [&_svg]:block [&_svg]:size-full [&_svg]:overflow-visible" style={LAYER} aria-hidden="true">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={LAYER_SVG} aria-hidden="true" focusable="false">
            <circle cx={C} cy={C} r={76} className="fill-none stroke-muted-foreground [stroke-dasharray:2_5] stroke-1" />
            <circle cx={C} cy={C - 76} r={3.5} className="fill-signal" />
            <circle cx={C} cy={C + 76} r={2.5} className="fill-system" />
          </svg>
        </div>

        <div className="pointer-events-none absolute inset-0 origin-center motion-safe:will-change-transform motion-safe:[animation:dial-needle_7s_var(--ease-in-out)_infinite] [&_svg]:block [&_svg]:size-full [&_svg]:overflow-visible" style={LAYER} aria-hidden="true">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={LAYER_SVG} aria-hidden="true" focusable="false">
            <path d={`M${f(needleX1)},${f(needleY1)} L${f(needleX2)},${f(needleY2)}`} className="stroke-signal [stroke-linecap:round] stroke-2" />
            <circle cx={needleX2} cy={needleY2} r={5} className="fill-signal" />
          </svg>
        </div>

        <ul className="list-none">
          {stages.flatMap((stage) =>
            stage.icons.map((tool, i) => {
              const angle = stage.at + (i === 0 ? -15 : 15);
              const [x, y] = pt(SOCKET_R, angle);
              const ping = ((((angle + 90) % 360) + 360) % 360 / 360) * SWEEP;
              const Icon = tool.icon;
              return (
                <li
                  key={tool.name}
                  className={`absolute top-(--y) left-(--x) grid size-[9cqi] -translate-x-1/2 -translate-y-1/2 place-items-center before:pointer-events-none before:absolute before:inset-0 before:rounded-full before:border-[1.5px] before:border-system before:opacity-0 before:content-[''] motion-safe:before:animate-[dial-ping_var(--sweep)_var(--ease-out)_var(--ping)_infinite] [&_svg]:size-1/2 motion-safe:[&_svg]:origin-center motion-safe:[&_svg]:animate-[dial-boot_600ms_var(--ease-out)_700ms_both] ${stage.id === "build" ? "before:border-signal" : ""}`}
                  style={
                    {
                      "--x": `${(x / SIZE) * 100}%`,
                      "--y": `${(y / SIZE) * 100}%`,
                      "--ping": `${ping.toFixed(2)}s`,
                    } as CSSProperties
                  }
                >
                  <Icon />
                  <span className="sr-only">{tool.name}</span>
                </li>
              );
            }),
          )}
        </ul>

        <ul className="sr-only">
          {stages.map((stage) => (
            <li key={stage.id}>
              {stage.name}: {stage.tools}
            </li>
          ))}
        </ul>

      </div>

      <figcaption id="dial-caption" className="mt-2 text-center text-sm text-muted-foreground">
        My stack, by stage of the work
      </figcaption>
    </figure>
  );
}
