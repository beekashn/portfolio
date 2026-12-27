"use client";

import { ArrowRight, Bot, Camera, CloudSun, Coffee, EyeOff, RotateCcw, Telescope, Terminal, Volume2, VolumeX, X } from "lucide-react";
import { useContext, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { preload } from "react-dom";
import { BackToTopButton } from "@/components/back-to-top-button";
import ClickSpark from "@/components/click-spark";
import { openTerminal } from "@/components/developer-tools";
import { useContactGuide } from "@/components/contact-guide";
import { MorseDecoder, MorseGuide } from "@/components/morse-guide";
import { PingLine } from "@/components/ping-line";
import { GoldenPing } from "@/components/hunt-trace";
import { pingSheet } from "@/lib/ping-sheets";
import { PingGear, usePokharaWeather } from "@/components/ping-environment";
import { usePokharaSky } from "@/components/theme-provider";
import { LetterButton } from "@/components/vault-letter";
import { followSection, onLeft } from "@/components/ping-placement";
import { bouncePing, dragPose, followScroll, lookAtPointer, playPingPose, poses, reaction, skillMagnet, spinPing, throwPath, traceLoop, trackThrow, wave, type Power } from "@/components/ping-motion";
import { gsap, REDUCED_MOTION } from "@/lib/gsap";
import { notifyPing, pingPreference, savePingPreference, subscribeToPingPreferences } from "@/lib/ping";
import { githubUrl, navItems, sectionNumber } from "@/lib/site-data";
import { scrollToSection, scrollToTop } from "@/lib/scroll-to-section";
import "./ping.css";

function homeGreeting(hour: number, returning: boolean) {
  if (hour < 5 || hour >= 22) {
    return returning ? "Hey, night owl! One more tour?" : "Up late? I’m Ping. Want a tour?";
  }
  const period = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  return returning ? `Good ${period}! Another lap?` : `Good ${period}! I’m Ping. Want a tour?`;
}

const tips: Record<string, string[]> = {
  orbit: [
    "Nobody else knows about this place.\nWell, except Bikash.",
    "He left you a letter.",
    "That stamp is from Pokhara. Look at the date!",
    "Come see where I keep my memories.",
  ],
  rewards: [
    "Eight planets, eight memories. Pick one!",
    "You can pause the orbits to catch a planet.",
    "Your certificate is ready. You earned it!",
  ],
  home: [
    "Double-tap me. I’ve got moves!",
    "Drag the sun or moon up or down!",
    "Drag sideways across the sky to time travel!",
    "Drop me on the sun or moon for a boost!",
    "Drop me on the theme switch!",
    "Drag those dots and dashes to me!",
    "Hold me to open my toolbox.",
    "Draw two circles to turn off gravity.",
  ],
  about: [
    "Bikash builds web apps in Pokhara.",
    "Fling me sideways through the edge!",
    "Curious how he builds it? Try Skills.",
  ],
  skills: [
    "Pick a tool. I’ll give you a clue.",
    "Drag me near the logos. I’m magnetic!",
    "Drop me on a key to pick a tool.",
    "Try Grafana for a peek at API health.",
  ],
  projects: [
    "Tap the middle project to peek inside.",
    "Drop me on a project to pick it.",
    "Trace an eight with me. Start in the middle!",
    "Find the API that remembers searches.",
  ],
  journey: [
    "Pick a year. I’ll wind back the clock.",
    "Drop me on a year to jump there.",
    "Open Highlights under Internship.",
  ],
  contact: [
    "Tap the plane to write to Bikash.",
    "Drop me on the plane to unfold it.",
    "Prefer your inbox? Copy his email.",
  ],
};

const mirroredWave = wave.map(frame => ({ ...frame, scale: "-1 1" }));
const glide = poses(14, 18);
const boost = poses(16, 36);

const glance = poses(2, 9);

function play(ping: HTMLDivElement, frames: Keyframe[], duration: number, iterations = 1) {
  const bot = ping.querySelector<HTMLElement>(".ping-bot")!;
  const mirror = frames === wave && center(bot).left < window.innerWidth / 2;
  return playPingPose(bot, mirror ? mirroredWave : frames, duration, iterations);
}

if (process.env.NODE_ENV === "development") {
  console.assert(new Set([0, 5, 12, 17, 22].map(hour => homeGreeting(hour, false))).size === 4,
    "Ping has four local-time greetings.");
  console.assert(["home", ...navItems.map(item => item.id)].every(id => new Set(tips[id]).size > 1),
    "Each stop needs different tips for repeat visits.");
  console.assert(boost.at(-1)?.backgroundPosition === "100% 100%", "Ping's flight ends on the last pose.");
}

function center(element: Element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left: left + width / 2, top: top + height / 2 };
}

function positionControls(ping: HTMLElement, panel: HTMLElement) {
  const guide = ping.querySelector(".ping-guide")!.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = panel;
  const x = guide.left < window.innerWidth / 2 ? guide.right + 8 : guide.left - width - 8;
  const beside = x >= 8 && x + width <= window.innerWidth - 8;
  const y = beside ? guide.top : guide.top > window.innerHeight / 2 ? guide.top - height - 8 : guide.bottom + 8;
  panel.style.left = `${Math.max(8, Math.min(x, window.innerWidth - width - 8))}px`;
  panel.style.top = `${Math.max(8, Math.min(y, window.innerHeight - height - 8))}px`;
}

function reach(ping: HTMLDivElement, dx: number, dy: number, duration: number) {
  const hand = dx > 0 ? mirroredWave : wave;
  if (!play(ping, hand.slice(0, 13), duration / 2, 2)) return;
  const angle = Math.atan2(dy, dx);
  // Translate independently of the sprite's mirrored scale.
  ping.querySelector(".ping-bot")!.animate([
    { translate: "0 0", rotate: "0deg" },
    { translate: `${Math.cos(angle) * 14}% ${Math.sin(angle) * 14}%`, rotate: dx > 0 ? "9deg" : "-9deg" },
    { translate: "0 0", rotate: "0deg" },
  ], { duration, easing: "ease-in-out", id: "ping-reach" });
}

function dance(ping: HTMLDivElement, secret = false) {
  if (!play(ping, wave, 1320, secret ? 2 : 1)) return;
  const guide = ping.querySelector(".ping-guide")!;
  guide.getAnimations().find(animation => animation.id === "ping-dance")?.cancel();
  guide.animate([
    { transform: "none" },
    { transform: "translate(-6%, -14%) rotate(-12deg)" },
    { transform: "translateY(3%) scale(1.04, .96)" },
    { transform: "translate(6%, -14%) rotate(12deg)" },
    { transform: "none" },
  ], { duration: 660, iterations: secret ? 4 : 2, easing: "ease-in-out", id: "ping-dance" });
  if (secret) {
    guide.querySelector(".ping-bot")!.animate([
      { transform: "none" },
      { transform: "translateY(6%) scale(1.1, .9)", offset: .28 },
      { transform: "translateY(-42%) rotate(180deg)", offset: .45 },
      { transform: "translateY(4%) rotate(360deg) scale(1.08, .92)", offset: .62 },
      { transform: "rotate(360deg)", offset: .72 },
      { transform: "rotate(360deg)" },
    ], { duration: 2640, easing: "ease-in-out", id: "ping-spin" });
  }
}

function enterFromRight(ping: HTMLDivElement, greet: () => void) {
  const guide = ping.querySelector<HTMLButtonElement>(".ping-guide")!;
  const bot = guide.querySelector<HTMLElement>(".ping-bot")!;
  ping.dataset.entering = "";
  const strip = new Image();
  strip.src = pingSheet("entry", ping.hasAttribute("data-golden"));
  let cancelled = false;
  let travel: Animation | undefined;
  let steps: Animation | undefined;
  let hello: Animation | undefined;
  let arrival: Animation | undefined;

  function stop() {
    arrival?.cancel();
    if (cancelled) return;
    cancelled = true;
    travel?.cancel();
    steps?.cancel();
    hello?.cancel();
    bot.style.removeProperty("background");
    delete ping.dataset.entering;
  }

  function arrive() {
    if (cancelled) return;
    stop();
    ping.dataset.ready = "";
    const welcome = guide.querySelector(".ping-arrival");
    if (!welcome) return greet();
    arrival = welcome.animate([
      { opacity: 0 }, { opacity: 1, offset: .12 },
      { opacity: 1, offset: .86 }, { opacity: 0 },
    ], { duration: 1250 });
    arrival.onfinish = greet;
  }

  strip.decode().then(() => {
    if (cancelled) return;
    ping.dataset.ready = "";
    // Anchor the peek to the viewport even if the section's landing spot changes.
    // A guide docked in the mobile header is statically positioned, so it needs a translation.
    const docked = ping.hasAttribute("data-docked");
    const edge = docked
      ? { transform: `translateX(${document.documentElement.clientWidth - center(guide).left}px)` }
      : { left: "100%" };
    const timing = { duration: 2250, fill: "forwards" } as const;
    const walkStart = .6;
    // Hold frame 9 with both hands on the edge, then take three steps home.
    const peek = 9 * 100 / 29;
    bot.style.background = `url("${strip.src}") 0 0 / 3000% 100% no-repeat`;
    steps = bot.animate([
      { backgroundPosition: "0% 0%", easing: "steps(9)" },
      { backgroundPosition: `${peek}% 0%`, offset: .2 },
      { backgroundPosition: `${peek}% 0%`, offset: walkStart, easing: "steps(20)" },
      { backgroundPosition: "100% 0%" },
    ], timing);
    hello = guide.querySelector(".ping-hello")!.animate([
      { opacity: 0, offset: .16 },
      { opacity: 1, offset: .22 },
      { opacity: 1, offset: .53 },
      { opacity: 0, offset: walkStart },
    ], timing);
    travel = guide.animate([
      edge,
      { ...edge, offset: walkStart, easing: "ease-in-out" },
      docked ? { transform: "translateX(0)" } : { left: "var(--x)" },
    ], timing);
    travel.onfinish = arrive;
  }, arrive);
  return stop;
}

type DropOrigin = ReturnType<typeof center>;

// Mobile browser controls resize the viewport without changing its usable width.
function dropWidthChanged(start: number, current: number) {
  return Math.abs(start - current) >= 48;
}

if (process.env.NODE_ENV === "development") {
  console.assert(!dropWidthChanged(390, 390) && !dropWidthChanged(390, 375) && dropWidthChanged(390, 844),
    "Keep Ping airborne through toolbar changes and stop on large width changes.");
}

// Frames 5 and 7 have a baked-in tilt. Let the flight path rotate the upright poses.
const parachuteFrames = [
  [0, 0], [1, .08], [2, .13], [3, .18], [4, .24], [6, .46],
  [8, .68], [9, .81], [10, .88], [11, .94], [11, 1],
].map(([i, offset]) => ({
  offset,
  backgroundPosition: `${(i % 4) * 100 / 3}% ${Math.floor(i / 4) * 50}%`,
  easing: "step-end",
}));

function parachuteIn(ping: HTMLDivElement, origin: DropOrigin, land: () => void) {
  const guide = ping.querySelector<HTMLButtonElement>(".ping-guide")!;
  const sprite = guide.querySelector<HTMLElement>(".ping-parachute")!;
  const target = center(guide);
  const dx = origin.left - target.left;
  const dy = origin.top - target.top;
  // Leave enough room to open the canopy even when returning to a header dock.
  const fall = Math.max(138, -dy);
  const open = Math.max(94, fall * .32);
  const size = ping.hasAttribute("data-docked") ? 1.5 : 1;
  const width = document.documentElement.clientWidth;
  const direction = origin.left > width / 2 ? -1 : 1;
  const amplitude = Math.min(54, width * .085);
  const margin = guide.offsetWidth * size * .7 + amplitude;
  // Ease toward an inset route while the canopy is open, leaving room for both swings.
  const inset = (x: number) => Math.max(0, margin - x) - Math.max(0, x + margin - width);
  const startInset = inset(origin.left), endInset = inset(target.left);
  const duration = 2450 + Math.min(650, Math.hypot(dx, dy) * .52);
  // Sample once, then let the browser interpolate the transforms between samples.
  const path = Array.from({ length: 101 }, (_, i) => {
    const t = i / 100;
    function ease(start: number, end: number) {
      const p = Math.min(1, Math.max(0, (t - start) / (end - start)));
      return p * p * (3 - 2 * p);
    }
    const glide = ease(0, .94);
    const inflate = ease(0, .26);
    const settle = ease(.64, .92);
    const wind = inflate * (1 - settle);
    const swing = direction * wind * Math.sin(4 * Math.PI * (t - .12));
    const inward = startInset * (1 - glide) + endInset * glide;
    const x = dx * (1 - glide) + inward * wind + amplitude * swing;
    const bounce = Math.sin(2 * Math.PI * ease(.85, 1));
    const y = dy + open * inflate + (fall - open) * glide - (dy + fall) * ease(.59, .94) + 3 * bounce;
    const scale = .38 + (size - .38) * inflate + (1 - size) * settle - .025 * bounce;
    return { transform: `translate(${x}px, ${y}px) rotate(${-9 * swing}deg) scale(${scale})` };
  });
  const travel = guide.animate(path, { duration });
  travel.pause();
  const events = new AbortController();
  const { signal } = events;
  let poses: Animation | undefined;
  const sheet = new Image();
  sheet.src = pingSheet("parachute", ping.hasAttribute("data-golden"));
  sheet.decode().then(() => {
    if (signal.aborted) return;
    sprite.style.backgroundImage = `url("${sheet.src}")`;
    ping.dataset.parachute = "open";
    poses = sprite.animate(parachuteFrames, { duration, fill: "both" });
    travel.play();
  }, () => {
    // The regular Ping sprite can still glide down and greet the visitor.
    if (!signal.aborted) travel.play();
  });
  if (process.env.NODE_ENV === "development") {
    const start = center(guide);
    console.assert(Math.hypot(start.left - origin.left, start.top - origin.top) < 1, "Ping drops from the Show Ping button.");
  }
  function stop() {
    events.abort();
    travel.onfinish = null;
    travel.cancel();
    poses?.cancel();
    delete ping.dataset.parachute;
  }
  travel.onfinish = () => {
    stop();
    land();
  };
  ping.addEventListener("keydown", stop, { signal });
  screen.orientation?.addEventListener("change", stop, { signal });
  window.addEventListener("resize", () => {
    if (dropWidthChanged(width, document.documentElement.clientWidth)) stop();
  }, { signal });
  return stop;
}

// Swoop to the middle of the page, loop once, then climb out past the far edge.
function planeRoute(guide: HTMLElement, direction: number, size: number) {
  const { left, top } = center(guide);
  const width = document.documentElement.clientWidth, height = window.innerHeight;
  const run = direction === 1 ? width - left : left;
  const loopX = run * .45, loopY = height * .58 - top, radius = Math.min(120, width * .17);
  const exitX = run + guide.offsetWidth * size * 1.5, exitY = height * .1 - top;
  const points = [
    ...Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      return [loopX * t, loopY * t * t * (3 - 2 * t)];
    }),
    ...Array.from({ length: 36 }, (_, i) => {
      const angle = (i + 1) * Math.PI / 18;
      return [loopX + radius * Math.sin(angle), loopY - radius * (1 - Math.cos(angle))];
    }),
    ...Array.from({ length: 24 }, (_, i) => {
      const t = (i + 1) / 24;
      return [loopX + (exitX - loopX) * t, loopY + (exitY - loopY) * t * t];
    }),
  ];
  let flown = 0, heading = 0;
  const steps = points.map(([x, y], i) => {
    if (i) {
      const dx = x - points[i - 1][0], dy = y - points[i - 1][1];
      flown += Math.hypot(dx, dy);
      // Accumulate the shortest turn so the loop never unwinds.
      const turn = Math.atan2(dy, dx) - heading;
      heading += Math.atan2(Math.sin(turn), Math.cos(turn));
    }
    return { x, y, heading, flown };
  });
  if (process.env.NODE_ENV === "development") {
    console.assert(steps[60].heading < -6, "Ping completes the loop on the paper plane.");
  }
  // Time each step by distance to keep the speed even.
  const frames = steps.map(step => {
    const offset = step.flown / flown;
    const scale = 1 + (size - 1) * Math.min(1, offset * 6);
    return {
      offset,
      transform: `translate(${direction * step.x}px, ${step.y}px) rotate(${direction * step.heading}rad) scale(${scale})`,
    };
  });
  return { frames, duration: Math.max(1800, Math.min(3000, flown / .8)) };
}

function ridePlane(ping: HTMLDivElement, land: () => void) {
  const guide = ping.querySelector<HTMLButtonElement>(".ping-guide")!;
  const plane = guide.querySelector<SVGSVGElement>(".ping-plane")!;
  const direction = center(guide).left < window.innerWidth / 2 ? 1 : -1;
  let stopLanding: (() => void) | undefined;
  ping.dataset.parachute = "plane";
  plane.style.scale = `${direction} 1`;
  const hop = guide.querySelector(".ping-bot")!.animate([
    { transform: "none" },
    { transform: "translateY(5%) scale(1.07, .92)", offset: .2, easing: "ease-out" },
    { transform: "translateY(-38%)", offset: .6, easing: "ease-in" },
    { transform: "none" },
  ], { duration: 620 });
  let travel = plane.animate([
    { translate: `${-160 * direction}% 40%`, opacity: 0 },
    { translate: "0 0", opacity: 1 },
  ], { duration: 620, easing: "ease-out" });
  travel.onfinish = () => {
    // Measure after boarding, once the sent message has settled the layout.
    const { frames, duration } = planeRoute(guide, direction, ping.hasAttribute("data-docked") ? 1.5 : 1);
    travel = guide.animate(frames, { duration, easing: "cubic-bezier(.4, .1, .8, .9)" });
    travel.onfinish = () => {
      ping.dataset.parachute = "";
      stopLanding = parachuteIn(ping, { left: center(guide).left, top: -guide.offsetHeight }, land);
    };
  };
  return () => {
    travel.onfinish = null;
    travel.cancel();
    hop.cancel();
    stopLanding?.();
    delete ping.dataset.parachute;
  };
}

function greetLanding(ping: HTMLDivElement, message: HTMLDivElement) {
  play(ping, wave, 1650);
  if (document.querySelector('#sky-info[data-open="true"]')) return;
  message.dataset.landed = "";
  message.showPopover();
}

const pickupSeconds = .43;

function makeJetSound(context: AudioContext) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.round(rate * 1.36), rate);
  const samples = buffer.getChannelData(0);
  const smoothing = 1 - Math.exp(-2 * Math.PI * 750 / rate);
  let air = 0, breeze = 0, phase = 0;
  for (let i = 0; i < samples.length; i++) {
    const progress = i / (samples.length - 1);
    const swell = Math.sin(Math.PI * progress) ** 2;
    // Two passes soften the hiss while the low tone rises gently.
    air += smoothing * (Math.random() * 2 - 1 - air);
    breeze += smoothing * (air - breeze);
    phase += 2 * Math.PI * (330 + 85 * progress) / rate;
    samples[i] = swell * (.065 * breeze + .006 * Math.sin(phase));
  }
  if (process.env.NODE_ENV === "development") {
    console.assert(samples.some(s => s !== 0) && samples.every(s => Math.abs(s) < .08), "Keep the jetpack sound quiet.");
  }
  return buffer;
}

let consoleGreeted = false;

function greetConsole(golden: boolean) {
  if (consoleGreeted) return;
  consoleGreeted = true;

  function greet(style = "") {
    console.log(
      `%c %c
Hey, curious developer!%c
I’m Ping, Bikash’s little assistant.
You found my hiding spot in the console.
Try ping.help() for commands or ping.cheatsheet() for hidden features.

Explore Bikash’s projects on GitHub
${githubUrl}`,
      style,
      "color: #ff995f; font-family: monospace; font-weight: bold",
      "",
    );
  }

  // Keep the console greeting independent of the full sprite sheet when Ping is hidden.
  const icon = new Image();
  icon.fetchPriority = "low";
  icon.onerror = () => greet();
  icon.onload = () => {
    const frame = document.createElement("canvas");
    frame.width = frame.height = icon.naturalWidth;
    const ctx = frame.getContext("2d");
    if (!ctx) return greet();
    ctx.drawImage(icon, 0, 0);
    greet(`background: url("${frame.toDataURL()}") no-repeat center / contain; padding: 64px; font-size: 1px;`);
  };
  icon.src = pingSheet("wave", golden);
}

export function Ping({ section, onShow }: { section: string; onShow?: () => void }) {
  const golden = useContext(GoldenPing);
  const [signal] = useContext(MorseGuide);
  const hidden = useSyncExternalStore(subscribeToPingPreferences, () => pingPreference("hidden"), () => null);
  const [origin, setOrigin] = useState<DropOrigin | null>(null);
  const vault = section === "orbit" || section === "rewards";
  useEffect(() => { if (!vault) greetConsole(golden); }, [vault, golden]);

  function show({ currentTarget }: React.MouseEvent<HTMLButtonElement>) {
    setOrigin(center(currentTarget));
    onShow?.();
    savePingPreference("hidden", false);
  }

  if (hidden === null) return <div className="ping" />;
  if (hidden && !matchMedia(REDUCED_MOTION).matches) preload(pingSheet("parachute", golden), { as: "image" });
  if (hidden && !signal) return (
    <>
      <div className="ping" data-no-click-spark>
        <button type="button" className="max-md:hidden!" title="Show Ping" aria-label="Show Ping" onClick={show}>
          <Bot size={19} aria-hidden="true" />
        </button>
        {!vault && <BackToTopButton onLaunch={() => scrollToTop()} />}
      </div>
      <button type="button" title="Show Ping" aria-label="Show Ping" onClick={show}
        className="show-ping inline-flex size-11 cursor-pointer touch-manipulation items-center justify-center rounded-full hover:bg-muted active:bg-border md:hidden">
        <Bot size={18} aria-hidden="true" />
      </button>
    </>
  );
  return <PingGuide section={section} origin={origin} vault={vault} />;
}

function PingGuide({ section, origin, vault }: { section: string; origin: DropOrigin | null; vault: boolean }) {
  const golden = useContext(GoldenPing);
  const [signal, setSignal] = useContext(MorseGuide);
  const decoding = signal !== null;
  const [contactPrompt] = useContactGuide();
  const weather = usePokharaWeather();
  const { sky, preview } = usePokharaSky();
  const exploring = preview !== null;
  const moon = sky?.moon;
  const weatherShown = useRef(false);
  const [greeting] = useState(() => vault ? "" : homeGreeting(new Date().getHours(), pingPreference("visited")));
  const resolvedTheme = sky ? sky.night ? "dark" : "light" : undefined;
  const previousTheme = useRef(resolvedTheme);
  const muted = useSyncExternalStore(subscribeToPingPreferences, () => !vault && pingPreference("muted"));
  const [reply, setReply] = useState("");
  const [touring, setTouring] = useState(false);
  const contact = section === "contact";
  const root = useRef<HTMLDivElement>(null);
  const celebration = useRef<React.ComponentRef<typeof ClickSpark>>(null);
  const tip = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const hold = useRef<number | undefined>(undefined);
  const cancelEntry = useRef<(() => void) | undefined>(undefined);
  const dragging = useRef<Animation | undefined>(undefined);
  const lastTap = useRef(-Infinity);
  const taps = useRef(0);
  const refreshTip = useRef<(...lines: string[]) => void>(() => {});
  const turns = useRef(new Map<string, number>());
  const [power, setPower] = useState<Power | null>(null);
  const moment = section === "home" && (exploring || reply === sky?.line) ? sky?.moment : null;
  const Prop = moment === "camera" ? Camera : moment === "coffee" ? Coffee : moment === "telescope" ? Telescope : null;
  const gear = weather?.line === reply && !exploring ? weather.gear
    : power === "solar" ? "shades"
    : moment === "shades" || moment === "lamp" ? moment
    : section === "journey" ? "cap" : null;
  const powerTimer = useRef<number | undefined>(undefined);
  const portals = useRef<HTMLSpanElement>(null);
  const magnet = useRef<ReturnType<typeof skillMagnet> | null>(null);
  const target = useRef<HTMLElement | null>(null);
  const drag = useRef({ id: -1, x: 0, y: 0, left: 0, top: 0, moved: false, turn: 0, spell: null as Power | null, trace: traceLoop(0, 0), track: trackThrow(0, 0, 0) });
  const toss = useRef<Animation | null>(null);
  const [position, setPosition] = useState<{ section: string | null; x: number; y: number } | null>(null);
  const flight = useRef<gsap.core.Timeline | null>(null);
  const audio = useRef<{ context: AudioContext; jet: AudioBuffer } | null>(null);
  const pendingLanding = useRef(false);
  const next = vault
    ? { id: section === "orbit" ? "rewards" : "orbit", label: section === "orbit" ? "Rewards" : "Back to orbit" }
    : navItems[navItems.findIndex(item => item.id === section) + 1];
  const progress = touring && !vault && section !== "home"
    ? `${sectionNumber(section)} / ${String(navItems.length).padStart(2, "0")}`
    : null;

  // Only a completed drop belongs to a section. A drag can cross section boundaries.
  if (position?.section && position.section !== section) setPosition(null);

  function powerUp(nextPower: Power, lunar = resolvedTheme === "dark") {
    window.clearTimeout(powerTimer.current);
    setPower(nextPower);
    powerTimer.current = window.setTimeout(() => setPower(null), 10_000);
    if (nextPower === "solar") {
      root.current?.querySelector(".ping-battery")?.getAnimations({ subtree: true }).forEach(animation => animation.currentTime = 0);
      const boost = lunar ? (moon?.line ?? "Moonlight boost!") : "Solar boost!";
      refreshTip.current(matchMedia(REDUCED_MOTION).matches ? boost : `${boost} Try a throw.`);
    }
    if (nextPower === "float") refreshTip.current("Zero gravity for ten seconds!");
    if (nextPower === "clones") refreshTip.current("Who turned on autoscaling?", "Three Pings. One very small team.");
  }

  function openControls() {
    if (decoding) setSignal(null);
    const panel = menu.current!;
    window.clearTimeout(hold.current);
    if (panel.matches(":popover-open") || root.current?.querySelector("[data-dragging]")) return;
    cancelEntry.current?.();
    tip.current?.hidePopover();
    panel.showPopover();
    positionControls(root.current!, panel);
    panel.querySelector<HTMLButtonElement>(":scope > button")?.focus({ preventScroll: true });
  }

  function advanceTour() {
    if (vault) {
      setTouring(section === "orbit");
      document.getElementById(next.id)?.scrollIntoView({ block: "start" });
      return;
    }
    setTouring(!!next);
    if (next) scrollToSection(next.id);
    else launch();
  }

  function restartTour() {
    menu.current?.hidePopover();
    setTouring(true);
    setReply("");
    toss.current?.cancel();
    setPosition(null);
    scrollToTop();
    if (section === "orbit") refreshTip.current();
    if (section === "home") refreshTip.current("Tour reset. First stop, About!");
  }

  function startDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || flight.current || drag.current.id !== -1) return;
    // A tap can finish the entrance. Only take over its position after the drag threshold.
    const origin = center(event.currentTarget);
    const animations = event.currentTarget.getAnimations();
    animations.find(animation => animation.id === "ping-dance")?.cancel();
    portals.current!.getAnimations().forEach(animation => animation.cancel());
    event.currentTarget.querySelector(".ping-bot")!.getAnimations()
      .filter(animation => animation.id === "ping-spin" || animation.id === "ping-reach")
      .forEach(animation => animation.cancel());
    if (toss.current?.playState === "running") {
      toss.current.cancel();
      root.current!.removeAttribute("data-docked");
      setPosition({ section, x: origin.left * 100 / document.documentElement.clientWidth, y: origin.top * 100 / window.innerHeight });
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      ...origin, moved: false, turn: 0, spell: null, trace: traceLoop(event.clientX, event.clientY),
      track: trackThrow(event.clientX, event.clientY, event.timeStamp),
    };
    hold.current = window.setTimeout(openControls, 550);
  }

  function movePing(event: ReactPointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (start.id !== event.pointerId || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    start.track(event.clientX, event.clientY, event.timeStamp);
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      window.clearTimeout(hold.current);
      if (menu.current?.matches(":popover-open")) return;
      start.moved = true;
      if (decoding) setSignal(null);
      lastTap.current = -Infinity;
      cancelEntry.current?.();
      tip.current?.hidePopover();
      dragging.current = dragPose(event.currentTarget.querySelector<HTMLElement>(".ping-bot")!);
      event.currentTarget.dataset.dragging = "";
      root.current!.removeAttribute("data-docked");
    }
    if (!magnet.current && section === "skills" && !matchMedia(REDUCED_MOTION).matches) magnet.current = skillMagnet();
    const left = start.left + dx, top = start.top + dy;
    if (section === "home") {
      const body = Array.from(document.querySelectorAll<HTMLElement>('.hero-sun[data-visible="true"]')).find(node => {
        const rect = node.getBoundingClientRect();
        return Math.hypot(left - rect.left - rect.width / 2, top - rect.top - rect.height / 2) < rect.width / 2;
      });
      if (body) event.currentTarget.dataset.sun = body.dataset.body;
      else delete event.currentTarget.dataset.sun;
    }
    if (magnet.current) event.currentTarget.toggleAttribute("data-magnetic", magnet.current.move(left, top));
    const hit = document.elementsFromPoint(event.clientX, event.clientY).find(element => element.matches(
      "[data-ping-theme], .hero-portrait, .skills-keys label, .project-model, .journey-stop, .contact-plane",
    ));
    if (hit !== target.current) {
      target.current?.removeAttribute("data-ping-target");
      target.current = hit instanceof HTMLElement && !hit.closest("[inert], :disabled") ? hit : null;
      target.current?.setAttribute("data-ping-target", "");
    }
    const spin = start.trace(event.clientX, event.clientY);
    if (spin) {
      if (start.turn) start.spell = start.turn === spin ? "float" : "clones";
      start.turn = spin;
    }
    spinPing(event.currentTarget, spin);
    setPosition({
      section: null,
      x: left * 100 / document.documentElement.clientWidth,
      y: top * 100 / window.innerHeight,
    });
  }

  function release(event: ReactPointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (start.id !== event.pointerId) return;
    window.clearTimeout(hold.current);
    if (!start.moved) return;
    const guide = event.currentTarget;
    if (start.spell) return powerUp(start.spell);
    if (guide.hasAttribute("data-sun")) return powerUp("solar", guide.dataset.sun === "moon");
    const { vx, vy } = start.track(event.clientX, event.clientY, event.timeStamp);
    const hit = target.current;
    if (!start.turn && hit?.isConnected && Math.hypot(vx, vy) < .65) {
      setPosition(null);
      if (hit.matches(".hero-portrait")) {
        if (!matchMedia(REDUCED_MOTION).matches) {
          hit.animate({ rotate: ["0deg", "-6deg", "5deg", "0deg"] }, { duration: 560, easing: "ease-out" });
        }
        refreshTip.current("Photobomb! Hi, Bikash.", "We should frame this one.");
      } else {
        hit.click();
      }
      play(root.current!, wave, 1000);
      return;
    }
    const landed = (thrown: boolean) => {
      if (start.turn) refreshTip.current("Full circle! Where’s north?", "One more spin and I’m a fan.");
      else if (!thrown && guide.hasAttribute("data-magnetic")) refreshTip.current("I’ve attracted some dependencies!", "Look at my little solar system!");
      else if (thrown) refreshTip.current("Whee! Stuck the landing.", "Air Ping, cleared to land!", "No jetpack needed!");
      else refreshTip.current("Nice spot. I’ll hover here.", "New desk, same robot.", "I like the view from here.");
    };
    if (window.matchMedia(REDUCED_MOTION).matches) return landed(false);
    const { left, top } = center(guide);
    const width = document.documentElement.clientWidth, height = window.innerHeight;
    const path = throwPath(left, top, vx, vy, width, height, guide.offsetWidth / 2 + 4, power);
    const end = path.at(-1);
    if (!end) return landed(false);
    setPosition({ section, x: end.left * 100 / width, y: end.top * 100 / height });
    const warp = path.findIndex(p => p.portal);
    let portal: Animation | undefined;
    if (warp >= 0) {
      const rims = portals.current!;
      rims.style.top = `${path[warp].top * 100 / height}dvh`;
      rims.getAnimations().forEach(animation => animation.cancel());
      portal = rims.animate([
        { opacity: 0, scale: "1 0" }, { opacity: 1, scale: "1 1", offset: .2 },
        { opacity: 1, offset: .6 }, { opacity: 0, scale: "1 0" },
      ], { delay: Math.max(0, warp * 16 - 150), duration: 720, easing: "ease-out" });
    }
    // Keep the throw and its landing in the same viewport-relative coordinates on rotation.
    toss.current = guide.animate(path.map((p, i) => ({
      left: `clamp(var(--edge), ${p.left * 100 / width}%, 100% - var(--edge))`,
      top: `clamp(var(--edge), ${p.top * 100 / height}dvh, 100dvh - var(--edge))`,
      opacity: p.portal ? 0 : 1,
      scale: warp < 0 || i === 0 ? 1 : Math.min(1, Math.abs(i - warp - .5) / 3),
    })), {
      duration: (path.length - 1) * 16, id: "ping-throw",
    });
    toss.current.oncancel = () => portal?.cancel();
    toss.current.onfinish = () => {
      if (warp >= 0) refreshTip.current("Shortcut!", "I call that horizontal scaling.");
      else landed(true);
    };
  }

  function drop(event: ReactPointerEvent<HTMLButtonElement>) {
    if (drag.current.id !== event.pointerId) return;
    drag.current.id = -1;
    const guide = event.currentTarget;
    if (drag.current.moved) {
      setPosition(current => current?.section === null ? { ...current, section } : current);
    }
    window.clearTimeout(hold.current);
    guide.removeAttribute("data-dragging");
    guide.removeAttribute("data-sun");
    guide.removeAttribute("data-magnetic");
    target.current?.removeAttribute("data-ping-target");
    target.current = null;
    magnet.current?.release();
    magnet.current = null;
    dragging.current?.cancel();
    if (toss.current?.playState === "running") return;
    if (drag.current.moved) bouncePing(guide);
  }

  function playJet(delay: number, signal?: AbortSignal) {
    if (pingPreference("muted")) return;
    try {
      if (!audio.current) {
        const context = new AudioContext();
        audio.current = { context, jet: makeJetSound(context) };
      }
      const { context, jet } = audio.current;
      // Schedule on the click so a suspended context can resume before ignition.
      if (context.state !== "running") void context.resume().catch(() => {});
      const source = context.createBufferSource();
      source.buffer = jet;
      const volume = context.createGain();
      source.connect(volume).connect(context.destination);
      source.start(context.currentTime + delay);
      signal?.addEventListener("abort", () => {
        volume.gain.setTargetAtTime(0, context.currentTime, .008);
        source.stop(context.currentTime + .04);
      }, { once: true });
    } catch {
      // Back-to-top still works if the browser blocks audio.
    }
  }

  function launch() {
    if (flight.current || drag.current.id !== -1) return;
    cancelEntry.current?.();
    toss.current?.cancel();
    const ping = root.current!;
    const pack = ping.querySelector<HTMLButtonElement>(".ping-pack")!;
    if (pack.disabled) return scrollToTop();
    if (window.matchMedia(REDUCED_MOTION).matches) {
      playJet(0);
      return scrollToTop();
    }

    // Keep the guide's hit area at its natural destination while the sprite flies.
    const guide = ping.querySelector<HTMLButtonElement>(".ping-guide")!;
    const bot = guide.querySelector<HTMLElement>(".ping-bot")!;
    const start = center(guide);
    const pickup = center(pack);
    const size = bot.offsetWidth;
    const spriteRatio = size / guide.offsetWidth;
    const compact = window.matchMedia("(max-width: 60rem)").matches;
    tip.current?.hidePopover();
    guide.inert = true;
    ping.dataset.flight = "pickup";
    const events = new AbortController();
    playJet(pickupSeconds, events.signal);
    play(ping, glide, pickupSeconds * 1000);
    const engine = bot.animate(boost, { duration: 1370, delay: pickupSeconds * 1000 });
    function finish() {
      events.abort();
      engine.cancel();
      gsap.set(bot, { clearProps: "left,top,scale,rotation" });
      delete ping.dataset.flight;
      guide.inert = false;
      flight.current = null;
    }
    // Start the pickup on the click, even after a long gap between frames.
    gsap.ticker.tick();
    flight.current = gsap.timeline({
      onInterrupt: finish,
      onComplete() {
        finish();
        // A slow frame can finish the flight before React mounts the home tip.
        pendingLanding.current = ping.dataset.stop !== "home";
        if (!pendingLanding.current) greetLanding(ping, tip.current!);
      },
    })
      .set(bot, { ...start, scale: size / bot.offsetWidth })
      .to(bot, { ...pickup, scale: .65, rotation: -14, duration: pickupSeconds, ease: "power2.inOut" })
      .call(() => { ping.dataset.flight = "boost"; })
      .to(bot, { rotation: 0, scale: .75, duration: .13 })
      .call(() => scrollToTop(.94))
      .to(bot, {
        left: window.innerWidth * .79, top: Math.max(120, window.innerHeight * (compact ? .55 : .32)),
        rotation: -9, scale: 1.25, duration: .99, ease: "power2.inOut",
      })
      .to(bot, {
        left: () => center(guide).left, top: () => center(guide).top,
        rotation: 0, scale: () => guide.offsetWidth * spriteRatio / bot.offsetWidth, duration: .48, ease: "power2.inOut",
      });
    for (const event of ["wheel", "touchstart", "pointerdown", "keydown"]) {
      window.addEventListener(event, () => flight.current?.kill(), { signal: events.signal, passive: true });
    }
  }

  useEffect(() => {
    const previous = previousTheme.current;
    previousTheme.current = resolvedTheme;
    if (exploring || (section === "home" && sky?.moment) || !previous || !resolvedTheme || previous === resolvedTheme) return;
    const timer = window.setTimeout(() => {
      if (!flight.current && !root.current?.querySelector("[data-dragging]")) {
        const dark = resolvedTheme === "dark";
        play(root.current!, reaction(dark ? "glow" : "squint"), 420, 2);
        if (dark) refreshTip.current("Lights out. I’ll glow!", "Dark mode. My night shift begins.");
        else refreshTip.current("Bright! Where are my shades?", "Lights on. Hello, sunshine!");
      }
    }, "startViewTransition" in document ? 600 : 0);
    return () => window.clearTimeout(timer);
  }, [resolvedTheme, exploring, section, sky?.moment]);

  const reactToSky = useEffectEvent(() => {
    const ping = root.current;
    if (!ping || !sky?.line || document.hidden || flight.current || touring || drag.current.id !== -1 ||
      (!exploring && tip.current?.matches(":popover-open"))) return;
    if (document.querySelector('#sky-info[data-open="true"]')) return;
    refreshTip.current(sky.line);
    const pose = sky.moment === "both" ? "puzzled" : sky.moment === "coffee" ? "stretch" : "glow";
    play(ping, reaction(pose), 600, 2);
  });
  const lastMoment = useRef<string | null>(null);
  useEffect(() => {
    if (section !== "home" || !sky?.moment) return;
    const event = sky.moment;
    if (!exploring && lastMoment.current === event) return;
    const timer = window.setTimeout(() => {
      if (!exploring) lastMoment.current = event;
      reactToSky();
    }, exploring ? 650 : lastMoment.current ? 1000 : 8500);
    return () => window.clearTimeout(timer);
  }, [section, sky?.moment, preview, exploring]);

  // Swap the atlas without restarting the current pose, flight or conversation.
  useEffect(() => {
    const ping = root.current!;
    const atlas = new Image();
    let active = true;
    atlas.srcset = pingSheet("guide@2x", golden) + " 2x";
    atlas.src = pingSheet("guide", golden);
    atlas.decode().then(() => {
      if (active) ping.style.setProperty("--ping-sprite", `url("${atlas.currentSrc}") 0 0 / 900% 2000%`);
    }, () => { if (active) ping.style.removeProperty("--ping-sprite"); });
    return () => {
      active = false;
      ping.style.removeProperty("--ping-sprite");
    };
  }, [golden]);

  useEffect(() => {
    const ping = root.current!;
    const guide = ping.querySelector<HTMLButtonElement>(".ping-guide")!;
    if (!vault) savePingPreference("visited", true);
    const reduced = window.matchMedia(REDUCED_MOTION);
    const stopScroll = followScroll(ping, reduced);
    let rest: number | undefined;
    let restingPose: Animation | undefined;
    let lastActivity = -Infinity;
    function restAfter(stage: number) {
      rest = window.setTimeout(() => {
        if (document.hidden || reduced.matches || flight.current || drag.current.id !== -1 ||
          toss.current?.playState === "running" || ping.hasAttribute("data-parachute") ||
          ping.querySelector(":popover-open")) return;
        if (stage === 2) {
          ping.dataset.asleep = "";
          return;
        }
        restingPose = play(ping, stage === 0 ? glance : reaction("stretch"), 760, 2);
        restAfter(stage + 1);
      }, [12_000, 15_000, 18_000][stage]);
    }
    function wake() {
      const now = performance.now();
      if (now - lastActivity < 500) return;
      lastActivity = now;
      window.clearTimeout(rest);
      restingPose?.cancel();
      restingPose = undefined;
      delete ping.dataset.asleep;
      if (!reduced.matches && !document.hidden) restAfter(0);
    }
    let paused: Animation[] = [];
    function visibility() {
      lastActivity = -Infinity;
      wake();
      if (document.hidden) {
        paused = ping.getAnimations({ subtree: true }).filter(animation => animation.playState === "running");
        for (const animation of paused) animation.pause();
        flight.current?.pause();
      } else {
        for (const animation of paused) if (animation.playState === "paused") animation.play();
        paused = [];
        flight.current?.resume();
      }
    }
    document.addEventListener("visibilitychange", visibility);
    const activity = ["pointermove", "pointerdown", "pointerup", "keydown", "scroll", "focus"];
    for (const event of activity) window.addEventListener(event, wake, { passive: true });
    reduced.addEventListener("change", wake);
    wake();
    let idle: number | undefined;
    let nearby = false;
    let nextReach = 0;
    let lookFrame = 0;
    function faceTip() {
      cancelAnimationFrame(lookFrame);
      lookFrame = 0;
      window.clearTimeout(idle);
      ping.style.removeProperty("--col");
      ping.style.removeProperty("--row");
    }
    function look(event: PointerEvent) {
      if (event.pointerType !== "mouse" || reduced.matches || flight.current || guide.hasPointerCapture(event.pointerId)) return;
      cancelAnimationFrame(lookFrame);
      lookFrame = requestAnimationFrame(() => trackPointer(event));
    }
    function trackPointer(event: PointerEvent) {
      lookFrame = 0;
      const { left, top } = center(guide);
      const x = event.clientX - left, y = event.clientY - top;
      const distance = Math.hypot(x, y);
      if (distance > 155) nearby = false;
      if (!nearby && distance < 105 && !event.buttons && performance.now() > nextReach &&
        ping.hasAttribute("data-ready") && !ping.hasAttribute("data-docked") && !ping.querySelector(":popover-open") &&
        !guide.getAnimations().length && !guide.getAnimations({ subtree: true }).some(animation => animation.id === "ping-pose")) {
        nearby = true;
        nextReach = performance.now() + 10_000;
        reach(ping, x, y, 640);
      }
      lookAtPointer(ping, x, y);
      window.clearTimeout(idle);
      idle = window.setTimeout(faceTip, 800);
    }
    ping.addEventListener("beforetoggle", faceTip, true);
    document.documentElement.addEventListener("pointerleave", faceTip);
    window.addEventListener("pointermove", look);
    return () => {
      stopScroll();
      document.removeEventListener("visibilitychange", visibility);
      for (const event of activity) window.removeEventListener(event, wake);
      reduced.removeEventListener("change", wake);
      window.clearTimeout(rest);
      window.clearTimeout(hold.current);
      restingPose?.cancel();
      cancelAnimationFrame(lookFrame);
      window.clearTimeout(idle);
      ping.removeEventListener("beforetoggle", faceTip, true);
      document.documentElement.removeEventListener("pointerleave", faceTip);
      flight.current?.kill();
      void audio.current?.context.close();
      audio.current = null;
      window.removeEventListener("pointermove", look);
    };
  }, [vault]);

  useLayoutEffect(() => {
    if (origin) root.current!.dataset.parachute = "";
  }, [origin]);

  useLayoutEffect(() => {
    const ping = root.current!;
    const message = tip.current!;
    const panel = menu.current!;
    const guide = ping.querySelector<HTMLButtonElement>(".ping-guide")!;
    const held = guide.hasAttribute("data-dragging");
    if (process.env.NODE_ENV === "development") {
      console.assert(held || !ping.hasAttribute("data-placed"), "Only an active drag can carry Ping into another section.");
    }
    const reduced = window.matchMedia(REDUCED_MOTION).matches;
    let fade: Animation | undefined;
    let timer: number | undefined;
    let delivery: Animation | undefined;
    function showTip(...lines: string[]) {
      showMessage(lines);
    }
    function showMessage(lines: string[], postGame = false) {
      if (ping.hasAttribute("data-morse") || document.querySelector(".morse-carry:popover-open") || flight.current || panel.matches(":popover-open") ||
        document.querySelector('dialog[open], #ping-runner, [data-menu-open="true"], #sky-info[data-open="true"]')) return;
      window.clearTimeout(timer);
      if (message.hasAttribute("data-landed")) message.hidePopover();
      message.toggleAttribute("data-post-game", postGame);
      if (section === "home") savePingPreference("welcomed", true);
      else if (!vault && !lines.length) savePingPreference(`tip:${section}`, true);
      if (!lines.length) lines = tips[section];
      const turn = turns.current.get(lines[0]) ?? 0;
      const line = lines[turn % lines.length];
      message.toggleAttribute("data-letter-intro", line === tips.orbit[0]);
      setReply(line);
      if (lines.length > 1) turns.current.set(lines[0], turn + 1);
      if (message.matches(":popover-open")) {
        if (fade) fade.currentTime = 0;
      } else message.showPopover();
    }
    function introduce() {
      if (drag.current.id !== -1 || toss.current?.playState === "running") return;
      if (message.hasAttribute("data-tour")) return showTip();
      if (section === "home") {
        if (!pingPreference("welcomed")) showTip(greeting);
      } else if (vault ? !turns.current.has(tips[section][0]) : !pingPreference(`tip:${section}`)) showTip();
    }
    refreshTip.current = showTip;
    function emailCopied() {
      if (flight.current || ping.querySelector("[data-dragging]")) return;
      showTip("Email copied. Ready to paste!", "Got it! Check your clipboard.");
      play(ping, wave, 1200);
    }
    function reactToSection(event: Event) {
      if (section === "contact") {
        if (flight.current || ping.querySelector("[data-dragging]") || !play(ping, wave, 1650)) return;
        toss.current?.cancel();
        message.hidePopover();
        cancelEntry.current?.();
        const { left, top } = center(ping.querySelector(".ping-bot")!);
        celebration.current?.spark(left, top);
        cancelEntry.current = ridePlane(ping, () => {
          play(ping, wave, 1000);
          showTip("Note delivered! What a ride.");
        });
        return;
      }
      if (!(event instanceof CustomEvent) || typeof event.detail !== "string") return;
      // Let rapid swipes settle before announcing the final selection.
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!ping.querySelector("[data-dragging]")) showMessage([event.detail], section === "home");
      }, 200);
    }
    function download(event: MouseEvent) {
      const link = event.target instanceof Element && event.target.closest('a[download][href$=".pdf"]');
      if (!link || event.defaultPrevented || flight.current || ping.querySelector("[data-dragging]")) return;
      const handedOver = () => showTip("One CV, hand-delivered!", "Another copy, fresh off the press!");
      if (window.matchMedia(REDUCED_MOTION).matches) return handedOver();
      delivery?.cancel();
      cancelEntry.current?.();
      ping.dataset.ready = "";
      message.hidePopover();
      window.clearTimeout(timer);
      const bot = ping.querySelector(".ping-bot")!;
      const from = center(bot);
      const to = center(link);
      const side = from.left < to.left ? 1 : -1;
      const hand = from.left + side * bot.getBoundingClientRect().width * .47;
      reach(ping, side, 0, 960);
      delivery = ping.querySelector(".ping-cv")!.animate([
        { left: from.left + "px", top: from.top + "px", opacity: 0, transform: "scale(.2)" },
        { left: hand + "px", top: from.top + "px", opacity: 1, transform: `rotate(${side * 12}deg)`, offset: .23 },
        { left: hand + "px", top: from.top - 7 + "px", opacity: 1, transform: "rotate(0deg)", offset: .42 },
        { left: (hand + to.left) / 2 + "px", top: Math.max(24, (from.top + to.top) / 2 - 70) + "px",
          opacity: 1, transform: `rotate(${side * 16}deg)`, offset: .7 },
        { left: to.left + "px", top: to.top - 12 + "px", opacity: 1, transform: "scale(.95)", offset: .91 },
        { left: to.left + "px", top: to.top + "px", opacity: 0, transform: "scale(.25)" },
      ], { duration: 1220, easing: "ease-in-out" });
      delivery.onfinish = handedOver;
    }
    function scheduleDismiss(event: ToggleEvent) {
      window.clearTimeout(timer);
      cancelEntry.current?.();
      fade?.cancel();
      if (event.newState !== "open") {
        setReply("");
        return;
      }
      ping.dataset.ready = "";
      if (ping.hasAttribute("data-morse")) return;
      const landed = message.hasAttribute("data-landed");
      fade = message.animate({ opacity: [1, 0] }, {
        delay: landed ? 2_000 : 5_000,
        duration: reduced ? 0 : landed ? 200 : 600,
        easing: "ease-in-out",
        fill: "forwards",
      });
      fade.onfinish = () => {
        const followUp = message.hasAttribute("data-letter-intro");
        message.hidePopover();
        if (followUp) showTip();
      };
    }
    let matched = 0, lastKey = 0;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.isComposing && message.matches(":popover-open")) {
        message.hidePopover();
      }
      if (event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
        event.defaultPrevented || (event.target instanceof HTMLElement &&
          (event.target.isContentEditable || event.target.closest("input, textarea, select, [role=textbox]")))) {
        matched = 0;
        return;
      }
      if (event.timeStamp - lastKey > 1200) matched = 0;
      lastKey = event.timeStamp;
      const key = event.key.toLowerCase();
      matched = key === "ping"[matched] ? matched + 1 : key === "p" ? 1 : 0;
      if (matched !== 4) return;
      matched = 0;
      if (flight.current || panel.matches(":popover-open") || ping.querySelector("[data-dragging]")) return;
      showTip("You spelled my name! Dance break!", "P-I-N-G! Encore time!");
      dance(ping, true);
    }
    // Opening a tip by hand counts as this section's introduction.
    message.addEventListener("beforetoggle", scheduleDismiss);
    window.addEventListener(`ping:${section}`, reactToSection);
    window.addEventListener("ping:email-copied", emailCopied);
    document.addEventListener("click", download);
    window.addEventListener("keydown", handleKey);
    // On rotation, let followSection dock or undock Ping before measuring the toolbox.
    let menuFrame = 0;
    function repositionMenu() {
      if (menuFrame || !panel.matches(":popover-open")) return;
      menuFrame = requestAnimationFrame(() => {
        menuFrame = 0;
        if (panel.matches(":popover-open")) positionControls(ping, panel);
      });
    }
    window.addEventListener("resize", repositionMenu);
    const rims = portals.current!;
    if (held) {
      guide.removeAttribute("data-sun");
      guide.removeAttribute("data-magnetic");
    } else if (origin && ping.hasAttribute("data-parachute")) {
      ping.dataset.ready = "";
      if (reduced) {
        delete ping.dataset.parachute;
        timer = window.setTimeout(() => showTip("Back on duty!"), 0);
      } else {
        cancelEntry.current = parachuteIn(ping, origin, () => {
          play(ping, wave, 1000);
          showTip("Touchdown! Miss me?");
        });
      }
    } else if (!reduced && !ping.hasAttribute("data-ready") &&
      (section === "orbit" || (section === "home" && !window.scrollY))) {
      cancelEntry.current = enterFromRight(ping, introduce);
    } else if (pendingLanding.current && section === "home") {
      pendingLanding.current = false;
      greetLanding(ping, message);
    } else {
      ping.dataset.ready = "";
      timer = window.setTimeout(introduce, reduced ? 0 : 450);
      if (!flight.current) play(ping, glide, 720);
    }
    return () => {
      window.clearTimeout(hold.current);
      window.clearTimeout(powerTimer.current);
      target.current?.removeAttribute("data-ping-target");
      target.current = null;
      magnet.current?.release();
      magnet.current = null;
      rims.getAnimations().forEach(animation => animation.cancel());
      setPower(null);
      cancelAnimationFrame(menuFrame);
      window.removeEventListener("resize", repositionMenu);
      window.removeEventListener(`ping:${section}`, reactToSection);
      window.removeEventListener("ping:email-copied", emailCopied);
      document.removeEventListener("click", download);
      if (panel.matches(":popover-open")) panel.hidePopover();
      setReply("");
      window.clearTimeout(timer);
      cancelEntry.current?.();
      cancelEntry.current = undefined;
      delivery?.cancel();
      fade?.cancel();
      toss.current?.cancel();
      message.removeEventListener("beforetoggle", scheduleDismiss);
      window.removeEventListener("keydown", handleKey);
    };
  }, [section, greeting, origin, vault]);

  useLayoutEffect(() => {
    if (!decoding) return;
    if (section !== "home") {
      setSignal(null);
      return;
    }
    const ping = root.current!;
    const message = tip.current!;
    cancelEntry.current?.();
    menu.current?.hidePopover();
    ping.dataset.ready = "";
    delete message.dataset.landed;
    if (message.matches(":popover-open")) message.getAnimations().forEach(animation => animation.cancel());
    else message.showPopover();
    message.querySelector("input")?.focus({ preventScroll: true });
    play(ping, wave, 1000);
    return () => {
      if (message.matches(":popover-open")) message.hidePopover();
    };
  }, [decoding, section, setSignal]);

  useLayoutEffect(() => followSection(root.current!, section), [section]);

  useEffect(() => {
    if (contact && contactPrompt && !root.current?.hasAttribute("data-parachute")) refreshTip.current(contactPrompt);
  }, [contact, contactPrompt]);

  return (
    <div ref={root} className="ping" data-stop={section} data-power={power ?? undefined} data-no-click-spark
      data-golden={golden || undefined}
      data-sky-moment={moment ?? undefined}
      data-placed={position ? (position.y < 50 ? "top" : "bottom") : undefined}
      style={{
        ...(position && { "--pin-x": `${position.x}%`, "--pin-y": `${position.y}dvh` }),
        "--shadow-x": sky?.shadowX ?? 0, "--shadow-length": sky?.shadowLength ?? 0,
        "--shadow-opacity": sky?.night ? .12 + .26 * sky.moonlight : .22,
      } as CSSProperties}
      data-morse={decoding || undefined}
      data-left={position ? position.x < 50 : onLeft(section)}>
      <span className="ping-cv" aria-hidden="true">CV</span>
      <span className="ping-portals" ref={portals} aria-hidden="true" />
      {contact && (
        <ClickSpark ref={celebration} className="pointer-events-none fixed top-0 left-0"
          shape="star" sparkColor={["#ff995f", "#54ffec", "#ffcd83"]} sparkCount={7}
          sparkRadius={76} sparkSize={10} duration={740} glow={1} spread={260} gravity={.2}>
          {null}
        </ClickSpark>
      )}
      <button type="button" className="ping-guide" aria-label="Ping, portfolio guide. Press Down Arrow for options." popoverTarget="ping-options"
        title="Tap for another tip. Hold or right-click for options."
        aria-keyshortcuts={section === "home" ? "ArrowDown Shift+F10 1 2 3" : "ArrowDown Shift+F10 2 3"}
        aria-controls="ping-tip" aria-describedby="ping-shortcuts"
        onContextMenu={event => { event.preventDefault(); openControls(); }}
        onKeyDown={event => {
          if (event.key === "ArrowDown" || (event.shiftKey && event.key === "F10")) {
            event.preventDefault();
            openControls();
          } else if (!event.repeat && !event.altKey && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
            if (event.key === "1" && section === "home") powerUp("solar");
            if (event.key === "2") powerUp("float");
            if (event.key === "3") powerUp("clones");
          }
        }}
        onPointerDownCapture={startDrag} onPointerMove={movePing}
        onPointerUp={release}
        onPointerCancel={drop}
        onLostPointerCapture={drop}
        onClick={event => {
          event.preventDefault();
          if ((drag.current.moved && event.detail) || menu.current?.matches(":popover-open") ||
            root.current?.hasAttribute("data-parachute")) return;
          taps.current = event.timeStamp - lastTap.current < 420 ? taps.current + 1 : 1;
          lastTap.current = event.timeStamp;
          if (taps.current === 7 && !vault) {
            taps.current = 0;
            notifyPing("arcade");
            return;
          }
          if (taps.current > 1) {
            if (taps.current === 2) {
              dance(root.current!);
              refreshTip.current("Two taps, two steps!", "You found my dance button!", "Encore? You got it!");
            } else {
              play(root.current!, reaction("puzzled"), 450, 2);
              if (taps.current === 3) refreshTip.current("Triple tap! I felt that.", "Three taps. Are we doing Morse?");
              if (taps.current === 5) refreshTip.current("Too many requests! I need a snack.", "Tiny robot. Very busy button.");
            }
            return;
          }
          if (section === "home" && sky?.line && reply !== sky.line && (exploring || weatherShown.current)) {
            refreshTip.current(sky.line);
          } else if (section === "home" && weather && !weatherShown.current) {
            weatherShown.current = true;
            refreshTip.current(weather.line);
          } else if (contact && contactPrompt) refreshTip.current(contactPrompt);
          else refreshTip.current();
          play(root.current!, wave, 1750);
        }}>
        <span id="ping-shortcuts" className="sr-only">Press 1 on the home section for solar power, 2 for zero gravity, or 3 for mini Pings.</span>
        <span className="ping-hello" aria-hidden="true">{section === "orbit" ? "Psst… over here!" : "Hello!"}</span>
        {section === "orbit" && <span className="ping-hello ping-arrival" aria-hidden="true">There you are!</span>}
        {section === "home" && <span className="ping-shadow" aria-hidden="true" />}
        {power === "clones" && <span className="ping-twins" aria-hidden="true" />}
        {power === "solar" && <span className="ping-battery" aria-hidden="true" />}
        {(origin || contact) && <span className="ping-parachute" aria-hidden="true" />}
        {contact && (
          <svg className="ping-plane" viewBox="0 0 200 90" aria-hidden="true"
            stroke="#15243d" strokeWidth="1.6" strokeLinejoin="round">
            <path d="M194 30L18 6L64 36Z" fill="#dfe6ef" />
            <path d="M194 30L70 54L80 84Z" fill="#ff914f" />
            <path d="M194 30L4 48L70 54Z" fill="#fff" />
          </svg>
        )}
        <span className="ping-bot" aria-hidden="true">
          <PingGear gear={gear} />
          {Prop && !gear && <Prop className="ping-sky-prop" />}
          <span className="ping-jets"><PingLine>Going up!</PingLine></span>
        </span>
      </button>
      <div ref={tip} id="ping-tip" key={section} popover="manual" data-reply={tips[section].includes(reply) ? undefined : ""} data-tour={touring ? "" : undefined}
        onBeforeToggle={event => {
          if (event.newState === "closed") {
            delete event.currentTarget.dataset.landed;
            if (decoding) setSignal(null);
          }
        }}>
        {decoding ? <MorseDecoder /> : (
          <>
            <p aria-live="polite">{progress && <span className="ping-progress">{progress}</span>}
              <PingLine>{reply}</PingLine>
              {weather?.line === reply && <a className="ping-credit" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>}
            </p>
            <p className="ping-landing"><PingLine>Back at the top!</PingLine></p>
            <button type="button" className="ping-next" popoverTarget="ping-tip" popoverTargetAction="hide"
              onClick={advanceTour}>
              {section === "home" ? "Start tour" : next?.label ?? "Home"}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </>
        )}
        <button type="button" aria-label="Close guide tip" popoverTarget="ping-tip" popoverTargetAction="hide" onClick={() => setTouring(false)}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div ref={menu} id="ping-options" popover="auto" role="group" aria-label="Ping options"
        onKeyDown={event => {
          if (event.key === "Escape") root.current?.querySelector<HTMLButtonElement>(".ping-guide")?.focus({ preventScroll: true });
        }}>
        {vault ? (
          <>
            <LetterButton />
            <button type="button" onClick={() => window.location.assign("/#hunt")}><Terminal /> Back to missions</button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => savePingPreference("muted", !muted)}>
              {muted ? <Volume2 /> : <VolumeX />} {muted ? "Unmute sounds" : "Mute sounds"}
            </button>
            <button type="button" onClick={() => {
              menu.current?.hidePopover();
              weatherShown.current = !!weather;
              refreshTip.current(weather?.line ?? "No weather update from Pokhara yet.");
            }}><CloudSun /> Pokhara weather</button>
            <button type="button" aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k" onClick={() => {
              menu.current?.hidePopover();
              root.current?.querySelector<HTMLButtonElement>(".ping-guide")?.focus({ preventScroll: true });
              openTerminal();
            }}><Terminal /> Open terminal</button>
          </>
        )}
        <button type="button" onClick={restartTour}><RotateCcw /> Restart tour</button>
        <button type="button" onClick={() => savePingPreference("hidden", true)}><EyeOff /> Hide Ping</button>
      </div>
      {!vault && <BackToTopButton onLaunch={launch} />}
    </div>
  );
}
