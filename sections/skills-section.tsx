"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Keyboard, MountainSnow } from "lucide-react";
import Image from "next/image";
import { SoftSkillsAndLanguages } from "@/components/soft-skills-and-languages";
import { notifyPing, pingPreference } from "@/lib/ping";
import { sectionNumber } from "@/lib/site-data";
import { tools } from "@/lib/skills";
import "./skills-section.css";

const letters = "QWERTYUIOPASDFGHJKLZXCVBN";
const columns = ["QA", "WS", "EDZ", "RFX", "TGC", "YHV", "UJB", "IKN", "OL", "P"];

const categories = ["All tools", "Backend", "Frontend", "Data & caching", "DevOps"].map(name => ({
  name,
  indices: tools.flatMap((tool, index) => name === "All tools" || tool[3] === name ? [index] : []),
}));

const compactLayout = "(width < 62rem), (height < 36rem)";

const toolTips: Record<typeof tools[number][0], string> = {
  "Node.js": "Node.js runs the Properties API.",
  TypeScript: "TypeScript checks my lines too!",
  JavaScript: "JavaScript catches your taps.",
  Express: "Express checks who gets in.",
  React: "I’m a React component. Hi!",
  "Next.js": "Next.js connects tenants to Stripe.",
  "Tailwind CSS": "Tailwind helps me fit your screen.",
  Vite: "Save a file. Vite refreshes the view.",
  PostgreSQL: "Property search starts with SQL.",
  Redis: "Same search twice? Redis remembers.",
  MongoDB: "Nested data? MongoDB likes that.",
  MySQL: "Two tables meet in a JOIN.",
  Firebase: "Firestore keeps the payment records.",
  Stripe: "Stripe pings the portal after checkout.",
  SendGrid: "SendGrid delivers payment updates.",
  JWT: "Signed token? Let’s check it first.",
  Docker: "Docker packs an app for the trip.",
  AWS: "EC2 runs the image from ECR.",
  Git: "A branch for every experiment!",
  GitHub: "Pull requests get a second pair of eyes.",
  "GitHub Actions": "Push code. Watch the build run.",
  Nginx: "Nginx points requests to the API.",
  Prometheus: "Prometheus counts API requests.",
  Grafana: "Slow request? Check the charts.",
  Postman: "Send a request. See what comes back.",
};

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

function makeDigitalTick(context: AudioContext) {
  const { sampleRate } = context;
  const buffer = context.createBuffer(1, Math.ceil(sampleRate * 0.024), sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate;
    const phase = 2 * Math.PI * 1450 * t;
    samples[i] = (0.105 * Math.sin(phase) + 0.025 * Math.sin(2 * phase)) * Math.exp(-280 * t);
  }
  return buffer;
}

function SkillLogo({ logo }: { logo: string }) {
  return <Image src={`/images/skills/${logo}.svg`} width={128} height={128} alt="" />;
}

function DialControls({ position, count, move }: {
  position: number;
  count: number;
  move: (step: number) => void;
}) {
  return (
    <div className="skills-controls">
      <button type="button" aria-label="Previous tool" onClick={() => move(-1)}>
        <ArrowLeft aria-hidden="true" />
      </button>
      <span><b key={position}>{String(position + 1).padStart(2, "0")}</b> / {String(count).padStart(2, "0")}</span>
      <button type="button" aria-label="Next tool" onClick={() => move(1)}>
        <ArrowRight aria-hidden="true" />
      </button>
    </div>
  );
}

export function SkillsSection() {
  // Keep both transitions continuous when the selection wraps through zero.
  const [categoryTurn, setCategoryTurn] = useState(0);
  const [toolTurn, setToolTurn] = useState(0);
  const category = wrap(categoryTurn, categories.length);
  const indices = categories[category].indices;
  const position = wrap(toolTurn, indices.length);
  const selected = indices[position];
  const [shortcuts, setShortcuts] = useState(false);
  const [name, logo, detail] = tools[selected];
  const workspace = useRef<HTMLDivElement>(null);
  const swipe = useRef({ x: 0, y: 0, steps: 0, sounded: 0, active: false });
  const audio = useRef<{ context: AudioContext; dial: AudioBuffer; key?: AudioBuffer } | null>(null);

  useEffect(() => () => {
    void audio.current?.context.close();
    audio.current = null;
  }, []);

  const tick = useCallback((count = 1) => {
    if (!count || pingPreference("muted")) return;
    try {
      if (!audio.current) {
        const context = new AudioContext();
        audio.current = { context, dial: makeDialTick(context) };
      }
      const { context, dial } = audio.current;
      if (context.state !== "running") void context.resume().catch(() => {});
      const buffer = matchMedia(compactLayout).matches ? dial : (audio.current.key ??= makeDigitalTick(context));
      for (let i = 0; i < count; i++) {
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.start(context.currentTime + i * 0.055);
      }
    } catch {
      // Controls still work when the browser blocks audio.
    }
  }, []);

  const moveCategory = useCallback((step: number, tool = selected, notify = true) => {
    const index = wrap(category + step, categories.length);
    if (step && notify) {
      const group = categories[index];
      const hint = tool === selected
        ? `${group.name} · ${group.indices.length} tools to explore.`
        : toolTips[tools[tool][0]];
      notifyPing("skills", hint);
    }
    setCategoryTurn(turn => turn + step);
    setToolTurn(Math.max(0, categories[index].indices.indexOf(tool)));
  }, [category, selected]);

  function moveTool(steps: number) {
    if (steps) {
      const index = indices[wrap(position + steps, indices.length)];
      notifyPing("skills", toolTips[tools[index][0]]);
    }
    setToolTurn(turn => turn + steps);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || !matchMedia(compactLayout).matches) return;
    swipe.current = { x: event.clientX, y: event.clientY, steps: 0, sounded: 0, active: true };
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    if (!swipe.current.active || !event.isPrimary) return;
    const track = event.currentTarget;
    const { x, y } = swipe.current;
    const dx = event.clientX - x;
    if (!swipe.current.steps && Math.abs(dx) < Math.max(6, Math.abs(event.clientY - y))) return;
    track.setPointerCapture(event.pointerId);
    const isCategory = track.classList.contains("skills-category");
    const distance = dx / track.clientWidth;
    swipe.current.steps = isCategory ? Math.max(-1, Math.min(1, distance / .55)) : distance * 5;
    track.style.setProperty("--swipe", String(swipe.current.steps));
    if (!isCategory && audio.current?.context.state === "running") {
      const step = Math.round(swipe.current.steps);
      tick(Math.abs(step - swipe.current.sounded));
      swipe.current.sounded = step;
    }
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (!swipe.current.active || !event.isPrimary) return;
    const track = event.currentTarget;
    track.style.removeProperty("--swipe");
    swipe.current.active = false;
    if (event.type !== "pointerup") return;
    if (track.classList.contains("skills-category")) {
      if (Math.abs(swipe.current.steps) >= .2) moveCategory(-Math.sign(swipe.current.steps));
      return;
    }
    const steps = Math.round(swipe.current.steps);
    if (steps) {
      // The first touch can only unlock audio on release.
      tick(Math.abs(steps - swipe.current.sounded));
      moveTool(-steps);
    }
  }

  const dragHandlers = { onPointerDown: startDrag, onPointerMove: drag, onPointerUp: endDrag, onPointerCancel: endDrag };

  useEffect(() => {
    const media = matchMedia(compactLayout);
    const resetCategory = () => moveCategory(-category, undefined, false);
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
        moveCategory(dialStep(group, category, categories.length), shortcut);
        return;
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        if (event.shiftKey) return;
        event.preventDefault();
        const step = event.key === "ArrowLeft" ? -1 : 1;
        if (target.closest(".skills-category")) {
          moveCategory(step);
          return;
        }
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
  }, [category, indices, tick, moveCategory]);

  return (
    <section id="skills" data-no-click-spark className="bg-secondary" aria-labelledby="skills-title">
      <div className="skills-layout mx-auto w-full max-w-(--container) px-(--gutter)" ref={workspace}>
        <header>
          <p className="skills-eyebrow"><span className="text-signal">{sectionNumber("skills")}</span> / Skills</p>
          <h2 id="skills-title">My tech stack.</h2>
          <p className="skills-hint">
            <Keyboard size={18} aria-hidden="true" />
            <span>Hold <kbd>Shift</kbd> to see shortcuts</span>
          </p>
        </header>

        <div className="skills-workspace">
          <div className="skills-category" role="group" aria-label="Tool category"
            style={{ "--count": categories.length, "--turn": categoryTurn } as CSSProperties} {...dragHandlers}>
            <button type="button" aria-label="Previous category" onClick={() => moveCategory(-1)}>
              <ChevronLeft aria-hidden="true" />
            </button>
            <h3 aria-live="polite" aria-atomic="true">
              {categories.map(({ name }, index) => (
                <span key={name} aria-hidden={index !== category}
                  style={{ "--step": dialStep(index, category, categories.length) } as CSSProperties}>
                  {name}
                </span>
              ))}
            </h3>
            <button type="button" aria-label="Next category" onClick={() => moveCategory(1)}>
              <ChevronRight aria-hidden="true" />
            </button>
            <p><b>{String(category + 1).padStart(2, "0")}</b> / {String(categories.length).padStart(2, "0")}</p>
          </div>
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
            <svg className="skills-scale" viewBox="0 0 100 100" fill="none" aria-hidden="true">
              <circle cx="50" cy="50" r="49" pathLength="360" stroke="var(--muted-foreground)"
                strokeWidth="1.75" strokeDasharray=".3 2.7" strokeDashoffset=".15" />
              <circle cx="50" cy="50" r="48.125" pathLength="360" stroke="var(--subtle)"
                strokeWidth="3.5" strokeDasharray=".6 14.4" strokeDashoffset=".3" />
            </svg>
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
                    checked={index === selected} onChange={() => moveTool(step)}
                    onClick={() => {
                      if (!matchMedia(compactLayout).matches) tick();
                      else if (step) tick(Math.abs(step) === 2 ? 2 : 1);
                    }}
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
          <SoftSkillsAndLanguages />
          <div>
            <dt><MountainSnow aria-hidden="true" /><span>Hobbies</span></dt>
            <dd>Chess, movies and travel</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
