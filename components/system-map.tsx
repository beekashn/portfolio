"use client";

import { Activity, ArrowRight, ListOrdered, Rocket, Send, StepForward } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { diagrams, getFlow, outcomes, services, type Action, type Instance, type Outcome } from "@/lib/system-flows";

const actionTones = { request: "blue", deploy: "violet", jobs: "blue", metrics: "teal" };
const actions = [
  { id: "request", label: "Request", Icon: Send },
  { id: "deploy", label: "Deploy", Icon: Rocket },
  { id: "jobs", label: "Jobs", Icon: ListOrdered },
  { id: "metrics", label: "Metrics", Icon: Activity },
] as const;

type Run = { action: Action; api: Instance; cached: boolean; index: number; id: number };

export function SystemMap({ labelledBy }: { labelledBy: string }) {
  const figure = useRef<HTMLElement>(null);
  const expires = useRef(0);
  const nextApi = useRef<Instance>("a");
  const [outcome, setOutcome] = useState<Outcome>("request");
  const [run, setRun] = useState<Run>({ action: "request", api: "a", cached: false, index: 0, id: 0 });
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(true);
  const { action, api, cached, index } = run;
  const { nodes, links } = diagrams[action];
  const { steps, result, responseAt } = getFlow(action, outcome, api, cached);
  const done = index === steps.length;
  const [from, to, detail, event] = steps[Math.min(index, steps.length - 1)];
  const returning = responseAt !== undefined && index >= responseAt;
  const tone = returning ? outcomes[outcome].tone : done ? "green" : actionTones[action];

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: .3 });
    if (figure.current) observer.observe(figure.current);
    return () => {
      observer.disconnect();
      query.removeEventListener("change", sync);
    };
  }, []);

  function start(next: Action) {
    setRun({ action: next, api: nextApi.current, cached: false, index: 0, id: run.id + 1 });
  }

  function advance() {
    if (event === "route") nextApi.current = api === "a" ? "b" : "a";
    if (event === "write") expires.current = Date.now() + 60_000;
    const hit = event === "read" && expires.current > Date.now();
    setRun({ ...run, cached: cached || hit, index: index + 1 });
  }

  return (
    <figure ref={figure} className="system-map" data-tone={tone} aria-labelledby={labelledBy}>
      <div className="system-actions" role="group" aria-label="Run a system flow">
        {actions.map(({ id, label, Icon }) => (
          <button key={id} type="button" onClick={() => start(id)}
            data-tone={actionTones[id]} aria-current={action === id}>
            <Icon aria-hidden="true" />
            {id === "request" ? <span className="system-request"><span>Send </span>request</span> : label}
          </button>
        ))}
        <Select
          value={outcome}
          onValueChange={(value) => {
            const next = value as Outcome;
            setOutcome(next);
            start("request");
          }}
        >
          <SelectTrigger aria-label={`Simulate HTTP response, ${outcomes[outcome].status}`}>
            <SelectValue>
              <span className="font-(family-name:--font-code)">{outcomes[outcome].status.slice(0, 3)}</span>
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="end">
            {Object.entries(outcomes).map(([id, { status }]) => (
              <SelectItem key={id} value={id}>
                <span className="mr-2 font-(family-name:--font-code)">{status.slice(0, 3)}</span>
                {status.slice(4)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="system-drawing" aria-hidden="true">
        <svg className="system-routes absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {links.map(({ a, b, d }) => {
            const active = !done && ((a === from && b === to) || (a === to && b === from));
            const visited = steps.slice(0, index).some(([x, y]) => (a === x && b === y) || (a === y && b === x));
            return (
              <g key={a + b} className={active ? "active" : visited ? "visited" : undefined}>
                <path d={d} />
                {active && !reduced && (
                  <path key={`${run.id}-${index}`} className="system-packet" d="M0 0h0"
                    style={{
                      offsetPath: `path("${d}")`,
                      animationDirection: from === a ? "normal" : "reverse",
                      animationPlayState: visible ? "running" : "paused",
                    }}
                    onAnimationEnd={advance} />
                )}
              </g>
            );
          })}
        </svg>
        <div className="system-protocols">
          {links.map(({ a, b, label, x, y, offset }) => label && (
            <span key={a + b} style={{ left: `${x}%`, top: `${y}%`, transform: `translateX(${offset * 100}%)` }}>
              {label}
            </span>
          ))}
        </div>
        {nodes.map(({ id: key, name, x, y, Icon }) => (
          <div key={key} className={Icon ? "system-node" : "system-node system-api"}
            data-service={key}
            data-active={key === to || (!done && key === from)}
            style={{ left: `${x}%`, top: `${y}%` }}>
            {Icon && <Icon style={{ color: "currentColor" }} />}
            {Icon ? <span>{name}</span> : name}
          </div>
        ))}
      </div>

      {reduced && !done && (
        <div className="system-controls">
          <button type="button" onClick={advance}>
            <StepForward aria-hidden="true" />Next step
          </button>
        </div>
      )}

      <figcaption aria-live={reduced || done ? "polite" : "off"} aria-atomic="true">
        {returning && (
          <b><span>{outcomes[outcome].status.slice(0, 3)}</span>{outcomes[outcome].status.slice(3)}</b>
        )}
        {done ? (
          <strong>{result}</strong>
        ) : (
          <>
            {!returning && <span className="system-count">Step {String(index + 1).padStart(2, "0")}</span>}
            <strong>{services[from].name} <ArrowRight aria-label="to" /> {services[to].name}</strong>
            <span>{detail}</span>
          </>
        )}
      </figcaption>
    </figure>
  );
}
