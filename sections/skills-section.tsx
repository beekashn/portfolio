"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Cloud, Database, Keyboard, Languages, Layers, MessagesSquare, MountainSnow, PanelsTopLeft, Server } from "lucide-react";
import Image from "next/image";
import { SectionReveal } from "@/components/section-reveal";
import "./skills-section.css";

const letters = "QWERTYUIOPASDFGHJKLZXCVBN";
const columns = ["QA", "WS", "EDZ", "RFX", "TGC", "YHV", "UJB", "IKN", "OL", "P"];
const tools = [
  ["Node.js", "nodejs", "I build APIs for search, login and account management.", "Backend"],
  ["TypeScript", "typescript", "I define the data that API routes and services exchange.", "Backend"],
  ["JavaScript", "javascript", "I handle browser events and asynchronous requests.", "Frontend"],
  ["Express", "express", "I write middleware for authentication and error handling.", "Backend"],
  ["React", "react", "I build interactive interfaces from reusable components.", "Frontend"],
  ["Next.js", "nextjs", "I use API routes to connect the tenant portal to Stripe.", "Frontend"],
  ["Tailwind CSS", "tailwindcss", "I style responsive layouts and support light and dark themes.", "Frontend"],
  ["Vite", "vite", "I run local development servers and build frontend assets.", "Frontend"],

  ["PostgreSQL", "postgresql", "I model property records and query them for search results.", "Data & caching"],
  ["Redis", "redis", "I cache frequent queries and set expiry times for results.", "Data & caching"],
  ["MongoDB", "mongodb", "I store and query records with nested document structures.", "Data & caching"],
  ["MySQL", "mysql", "I use joins to retrieve related records across tables.", "Data & caching"],
  ["Firebase", "firebase", "I keep payment records in Firestore as Stripe events arrive.", "Data & caching"],
  ["Stripe", "stripe", "I start checkout sessions and process payment webhooks.", "Backend"],
  ["SendGrid", "sendgrid", "I send email notifications when a payment changes status.", "Backend"],
  ["JWT", "jwt", "I verify signed tokens to protect API routes.", "Backend"],

  ["Docker", "docker", "I package services as images for repeatable deployments.", "DevOps"],
  ["AWS", "aws", "I deploy images from ECR to EC2 and manage settings with SSM.", "DevOps"],
  ["Git", "git", "I track changes and isolate work on branches.", "DevOps"],
  ["GitHub", "github", "I manage repositories and review changes in pull requests.", "DevOps"],
  ["GitHub Actions", "github-actions", "I automate image builds and releases to AWS.", "DevOps"],
  ["Nginx", "nginx", "I handle HTTPS and proxy incoming requests to backend services.", "DevOps"],
  ["Prometheus", "prometheus", "I collect request metrics from API services.", "DevOps"],
  ["Grafana", "grafana", "I chart request rates, latency and errors from Prometheus.", "DevOps"],
  ["Postman", "postman", "I test endpoints with different payloads and headers.", "Backend"],
] as const;

const categories = [
  { name: "All tools", icon: Layers },
  { name: "Backend", icon: Server },
  { name: "Frontend", icon: PanelsTopLeft },
  { name: "Data & caching", icon: Database },
  { name: "DevOps", icon: Cloud },
].map(group => ({
  ...group,
  indices: tools.flatMap((tool, index) => group.name === "All tools" || tool[3] === group.name ? [index] : []),
}));

const compactLayout = "(width < 62rem), (height < 36rem)";

function wrap(turn: number, length: number) {
  return ((turn % length) + length) % length;
}

function dialStep(index: number, selected: number, length: number) {
  const half = Math.floor(length / 2);
  return (index - selected + length + half) % length - half;
}

function makeDialTick(context: AudioContext) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.028), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / context.sampleRate;
    const click = (Math.random() - 0.5) * 0.18 + 0.09 * Math.sin(2 * Math.PI * 1050 * t);
    samples[i] = click * Math.exp(-220 * t);
  }
  return buffer;
}

function SkillLogo({ logo }: { logo: string }) {
  return <Image src={`/skills/${logo}.svg`} width={128} height={128} alt="" />;
}

function DialControls({ category = false, position, count, move }: {
  category?: boolean;
  position: number;
  count: number;
  move: (step: number) => void;
}) {
  const Previous = category ? ArrowUp : ArrowLeft;
  const Next = category ? ArrowDown : ArrowRight;
  const item = category ? "category" : "tool";
  return (
    <div className={`skills-nav ${category ? "skills-category-controls" : "skills-controls"}`}>
      <button type="button" aria-label={`Previous ${item}`} onClick={() => move(-1)}>
        <Previous aria-hidden="true" />
      </button>
      <span><b key={position}>{String(position + 1).padStart(2, "0")}</b> / {String(count).padStart(2, "0")}</span>
      <button type="button" aria-label={`Next ${item}`} onClick={() => move(1)}>
        <Next aria-hidden="true" />
      </button>
    </div>
  );
}

export function SkillsSection() {
  // Keep the rotation continuous when the selection wraps through zero.
  const [categoryTurn, setCategoryTurn] = useState(0);
  const [toolTurn, setToolTurn] = useState(0);
  const category = wrap(categoryTurn, categories.length);
  const indices = categories[category].indices;
  const position = wrap(toolTurn, indices.length);
  const selected = indices[position];
  const [shortcuts, setShortcuts] = useState(false);
  const [name, logo, detail] = tools[selected];
  const workspace = useRef<HTMLDivElement>(null);
  const swipe = useRef({ start: 0, steps: 0, sounded: 0, active: false, vertical: false });
  const audio = useRef<{ context: AudioContext; buffer: AudioBuffer } | null>(null);

  useEffect(() => () => {
    void audio.current?.context.close();
    audio.current = null;
  }, []);

  const tick = useCallback((count = 1) => {
    if (!count || !matchMedia(compactLayout).matches) return;
    try {
      if (!audio.current) {
        const context = new AudioContext();
        audio.current = { context, buffer: makeDialTick(context) };
      }
      const { context, buffer } = audio.current;
      if (context.state !== "running") void context.resume().catch(() => {});
      for (let i = 0; i < count; i++) {
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.start(context.currentTime + i * 0.055);
      }
    } catch {
      // Dial controls still work when the browser blocks audio.
    }
  }, []);

  const turnCategory = useCallback((steps: number, tool = selected) => {
    const next = categories[wrap(category + steps, categories.length)].indices;
    setCategoryTurn(turn => turn + steps);
    setToolTurn(Math.max(0, next.indexOf(tool)));
  }, [category, selected]);

  function moveTool(steps: number) {
    setToolTurn(turn => turn + steps);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || !matchMedia(compactLayout).matches) return;
    const vertical = event.currentTarget.getAttribute("aria-orientation") === "vertical";
    swipe.current = { start: vertical ? event.clientY : event.clientX, steps: 0, sounded: 0, active: true, vertical };
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    if (!swipe.current.active || !event.isPrimary) return;
    const track = event.currentTarget;
    const { vertical, start } = swipe.current;
    const delta = (vertical ? event.clientY : event.clientX) - start;
    if (Math.abs(delta) < 6 && !track.hasPointerCapture(event.pointerId)) return;
    track.setPointerCapture(event.pointerId);
    const pitch = vertical ? track.clientHeight / 3 : track.clientWidth / 5;
    swipe.current.steps = delta / pitch;
    track.style.setProperty("--swipe", String(swipe.current.steps));
    if (audio.current?.context.state === "running") {
      const step = Math.round(swipe.current.steps);
      tick(Math.abs(step - swipe.current.sounded));
      swipe.current.sounded = step;
    }
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (!swipe.current.active || !event.isPrimary) return;
    const track = event.currentTarget;
    const steps = Math.round(swipe.current.steps);
    track.style.removeProperty("--swipe");
    swipe.current.active = false;
    if (steps && event.type === "pointerup") {
      // The first touch can only unlock audio on release.
      tick(Math.abs(steps - swipe.current.sounded));
      if (swipe.current.vertical) turnCategory(-steps);
      else moveTool(-steps);
    }
  }

  const dragHandlers = { onPointerDown: startDrag, onPointerMove: drag, onPointerUp: endDrag, onPointerCancel: endDrag };

  useEffect(() => {
    const media = matchMedia(compactLayout);
    const resetCategory = () => turnCategory(-category);
    media.addEventListener("change", resetCategory);
    const root = workspace.current!;
    const radios = Array.from(root.querySelectorAll<HTMLInputElement>(".skills-keys input"));
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof HTMLElement) || target.isContentEditable) return;
      if (target !== document.body && !root.contains(target) && !target.matches("[data-site-header] nav button[aria-current=true]")) return;
      const bounds = root.getBoundingClientRect();
      const middle = bounds.top + bounds.height / 2;
      if (middle < 0 || middle > window.innerHeight) return;

      if (event.key === "Shift") {
        setShortcuts(true);
        return;
      }
      const key = event.code.startsWith("Key") ? event.code.slice(3) : event.key.toUpperCase();
      const shortcut = key.length === 1 ? letters.indexOf(key) : -1;
      let index = indices.indexOf(shortcut);
      if (shortcut >= 0 && index < 0) {
        tick();
        const group = categories.findIndex(group => group.name === tools[shortcut][3]);
        turnCategory(dialStep(group, category, categories.length), shortcut);
        return;
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        if (event.shiftKey || target.closest(".skills-categories")) return;
        event.preventDefault();
        const step = event.key === "ArrowLeft" ? -1 : 1;
        index = (radios.findIndex(radio => radio.checked) + step + radios.length) % radios.length;
      }
      const radio = radios[index];
      if (radio) {
        radio.click();
        if (target instanceof HTMLInputElement) radio.focus({ preventScroll: true });
      }
    }
    const hideShortcuts = () => setShortcuts(false);
    function onKeyUp(event: KeyboardEvent) {
      if (event.key === "Shift" && !event.shiftKey) hideShortcuts();
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", hideShortcuts);
    return () => {
      media.removeEventListener("change", resetCategory);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", hideShortcuts);
    };
  }, [category, indices, tick, turnCategory]);

  return (
    <SectionReveal>
      <section id="skills" data-no-click-spark className="bg-secondary border-b border-border" aria-labelledby="skills-title">
        <div className="skills-layout mx-auto w-full max-w-(--container) px-(--gutter)" ref={workspace} data-reveal>
          <header>
            <p className="skills-eyebrow"><span className="text-signal">03</span> / Skills</p>
            <h2 id="skills-title">My tech stack.</h2>
            <p className="skills-hint">
              <Keyboard size={18} aria-hidden="true" />
              <span>Hold <kbd>Shift</kbd> to see shortcuts</span>
            </p>
          </header>

          <DialControls category position={category} count={categories.length} move={step => { tick(); turnCategory(step); }} />
          <div className="skills-categories" role="radiogroup" aria-label="Tool category" aria-orientation="vertical"
            style={{ "--count": categories.length, "--turn": categoryTurn } as CSSProperties} {...dragHandlers}>
            {categories.map(({ name, icon: Icon }, index) => {
              const step = dialStep(index, category, categories.length);
              return (
                <label key={name} style={{ "--step": step } as CSSProperties} data-near={Math.abs(step) < 2}>
                  <input type="radio" className="sr-only" name="skill-category" checked={index === category}
                    onChange={() => { tick(); turnCategory(step); }} />
                  <span>{name}</span>
                  <Icon aria-hidden="true" />
                </label>
              );
            })}
          </div>

          <div className="skills-workspace">
            <div className="skills-readout">
              <div className="skills-display" role="status" aria-atomic="true">
                <div key={logo}>
                  <SkillLogo logo={logo} />
                  <h3>{name}</h3>
                  <p>{detail}</p>
                </div>
              </div>
              <DialControls position={position} count={indices.length} move={step => { tick(); moveTool(step); }} />
            </div>
            <div
              key={category} className="skills-keys" role="radiogroup" aria-label="Technology" data-shortcuts={shortcuts}
              style={{ "--count": indices.length, "--turn": toolTurn } as CSSProperties} {...dragHandlers}
            >
              {indices.map((index, slot) => {
                const [label, logo] = tools[index];
                const step = dialStep(slot, position, indices.length);
                return (
                  <label key={label} title={`${label} (${letters[index]})`}
                    style={{ "--step": step } as CSSProperties}
                    data-near={Math.abs(step) <= 2}
                    data-column={columns.find(column => column.includes(letters[index]))}
                  >
                    <input type="radio" name="technology" className="sr-only"
                      aria-label={label} aria-keyshortcuts={letters[index]}
                      checked={index === selected} onChange={() => { tick(Math.abs(step) === 2 ? 2 : 1); moveTool(step); }}
                    />
                    <span>
                      <SkillLogo logo={logo} />
                      <kbd aria-hidden="true">{letters[index]}</kbd>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <dl className="skills-profile">
            <div>
              <dt><MessagesSquare aria-hidden="true" /><span>Soft skills</span></dt>
              <dd>Problem solving, communication and teamwork</dd>
            </div>
            <div>
              <dt><Languages aria-hidden="true" /><span>Languages</span></dt>
              <dd>Nepali&nbsp;<span>(native)</span> and English&nbsp;<span>(professional)</span></dd>
            </div>
            <div>
              <dt><MountainSnow aria-hidden="true" /><span>Hobbies</span></dt>
              <dd>Hiking, photography and chess</dd>
            </div>
          </dl>
        </div>
      </section>
    </SectionReveal>
  );
}
