"use client";

import type { ComponentType, CSSProperties, SVGProps } from "react";
import { Globe, Pause, Play } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { brandIcons } from "@/components/brand-icons";

/**
 * The system map: the backend this work covers, drawn as a blueprint.
 * Requests (orange) run client → Nginx → API → Redis / PostgreSQL and come
 * back as responses (teal); the release path (teal) runs CI → AWS → API;
 * metrics rise to Prometheus. Every node comes from the projects and skills
 * on this page.
 *
 * Coordinates live in one 680 × 520 viewBox. The SVG draws the grid, wires
 * and packets; the nodes are HTML laid over it at the same coordinates, so
 * their text stays real, selectable and readable by screen readers.
 */

const VB_W = 680;
const VB_H = 520;

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
type MapNode = { id: string; name: string; sub: string; x: number; y: number; icons: Icon[] };

const nodes: MapNode[] = [
  { id: "ci", name: "CI pipeline", sub: "Actions + Docker", x: 92, y: 62, icons: [brandIcons.githubActions, brandIcons.docker] },
  { id: "aws", name: "AWS", sub: "ECR, EC2, SSM", x: 330, y: 62, icons: [brandIcons.aws] },
  { id: "obs", name: "Metrics", sub: "Prometheus, Grafana", x: 580, y: 62, icons: [brandIcons.prometheus, brandIcons.grafana] },
  { id: "client", name: "Client", sub: "HTTPS request", x: 92, y: 270, icons: [Globe] },
  { id: "edge", name: "Edge", sub: "Nginx, TLS", x: 330, y: 270, icons: [brandIcons.nginx] },
  { id: "api", name: "API", sub: "JWT, RBAC, rate limits", x: 580, y: 270, icons: [brandIcons.nodejs, brandIcons.typescript] },
  { id: "cache", name: "Cache", sub: "Redis, TTL", x: 400, y: 448, icons: [brandIcons.redis] },
  { id: "db", name: "Database", sub: "PostgreSQL", x: 600, y: 448, icons: [brandIcons.postgresql] },
];

type Route = {
  id: string;
  d: string;
  kind: "request" | "response" | "release" | "metrics";
  dur: number;
  packets: number;
  delay: number;
  label?: { text: string; x: number; y: number; anchor?: "start" | "middle" | "end" };
};

const routes: Route[] = [
  { id: "request", d: "M92,270 H580", kind: "request", dur: 3.2, packets: 2, delay: 0, label: { text: "HTTPS", x: 211, y: 258 } },
  { id: "response", d: "M580,282 H92", kind: "response", dur: 3.2, packets: 2, delay: 1.6, label: { text: "proxy", x: 455, y: 258 } },
  { id: "cache", d: "M556,270 V360 H400 V448", kind: "request", dur: 2.6, packets: 1, delay: 1.2, label: { text: "cache lookup", x: 478, y: 350 } },
  { id: "query", d: "M610,270 V448", kind: "request", dur: 2.2, packets: 1, delay: 2.4, label: { text: "query", x: 618, y: 372, anchor: "start" } },
  { id: "release", d: "M92,62 H330 V166 H546 V270", kind: "release", dur: 5.2, packets: 1, delay: 0.4, label: { text: "build, push image, deploy", x: 211, y: 50 } },
  { id: "metrics", d: "M600,270 V62", kind: "metrics", dur: 2.8, packets: 1, delay: 0.8, label: { text: "metrics", x: 608, y: 172, anchor: "start" } },
];

export function SystemMap({ labelledBy }: { labelledBy: string }) {
  const uid = useId().replace(/:/g, "");
  const figureRef = useRef<HTMLElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [motion, setMotion] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const inViewRef = useRef(true);

  // Packets only exist when motion is welcome.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotion(!query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // Pause off screen and in hidden tabs; resume only if not paused by hand.
  useEffect(() => {
    if (!motion) return;
    const svg = svgRef.current;
    const figure = figureRef.current;
    if (!svg || !figure) return;

    const apply = () => {
      if (inViewRef.current && !document.hidden && !pausedRef.current) svg.unpauseAnimations();
      else svg.pauseAnimations();
    };
    const observer = new IntersectionObserver(([entry]) => {
      inViewRef.current = entry.isIntersecting;
      apply();
    });
    observer.observe(figure);
    document.addEventListener("visibilitychange", apply);
    apply();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", apply);
    };
  }, [motion]);

  const togglePause = () => {
    const next = !pausedRef.current;
    pausedRef.current = next;
    setPaused(next);
    const svg = svgRef.current;
    if (!svg) return;
    if (next) svg.pauseAnimations();
    else if (inViewRef.current) svg.unpauseAnimations();
  };

  const routeId = (id: string) => `${uid}-route-${id}`;

  return (
    <figure ref={figureRef} className="map" aria-labelledby={labelledBy}>
      <div className="map__canvas">
        <svg
          ref={svgRef}
          className="map__svg"
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <pattern id={`${uid}-grid`} width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="1" className="map__grid-dot" />
            </pattern>
          </defs>

          <rect x="0" y="0" width={VB_W} height={VB_H} fill={`url(#${uid}-grid)`} />

          {/* Registration marks at the corners: a blueprint, not a card. */}
          <path className="map__mark" d="M2,22 V2 H22 M658,2 H678 V22 M678,498 V518 H658 M22,518 H2 V498" />

          {routes.map((route) => (
            <path key={route.id} id={routeId(route.id)} d={route.d} className={`map__wire map__wire--${route.kind}`} />
          ))}

          {routes.map((route) =>
            route.label ? (
              <text
                key={`${route.id}-label`}
                x={route.label.x}
                y={route.label.y}
                textAnchor={route.label.anchor ?? "middle"}
                className="map__wire-label"
              >
                {route.label.text}
              </text>
            ) : null,
          )}

          {motion &&
            routes.flatMap((route) =>
              Array.from({ length: route.packets }, (_, n) => {
                const begin = route.delay + (n * route.dur) / route.packets;
                return (
                  <g key={`${route.id}-packet-${n}`} className={`map__packet map__packet--${route.kind}`} opacity="0">
                    <circle r="7" className="map__packet-halo" />
                    <circle r="3.5" className="map__packet-core" />
                    {/* Hidden until its first run starts, so it never waits at the origin. */}
                    <set attributeName="opacity" to="1" begin={`${begin}s`} fill="freeze" />
                    <animateMotion dur={`${route.dur}s`} begin={`${begin}s`} repeatCount="indefinite" fill="freeze">
                      <mpath href={`#${routeId(route.id)}`} />
                    </animateMotion>
                  </g>
                );
              }),
            )}
        </svg>

        <ol className="map__nodes">
          {nodes.map((node) => (
            <li
              key={node.id}
              className="map__node cut"
              data-node={node.id}
              style={{ "--x": `${(node.x / VB_W) * 100}%`, "--y": `${(node.y / VB_H) * 100}%` } as CSSProperties}
            >
              <span className="map__node-head">
                <span className="map__node-icons">
                  {node.icons.map((Icon, i) => (
                    <Icon key={i} aria-hidden="true" />
                  ))}
                </span>
                <span className="map__node-name">{node.name}</span>
              </span>
              <span className="map__node-sub">{node.sub}</span>
            </li>
          ))}
        </ol>

        {motion && (
          <button
            type="button"
            className="key key--icon map__pause"
            onClick={togglePause}
            aria-pressed={paused}
            aria-label={paused ? "Play the system map" : "Pause the system map"}
          >
            {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </button>
        )}
      </div>

    </figure>
  );
}
