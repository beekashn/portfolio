"use client";

import { useEffect, useRef } from "react";
import { useInView, useReducedMotion } from "motion/react";
import type { TimelineItem } from "@/lib/site-data";

type Milestone = TimelineItem["milestone"];

const width = 640;
const height = 460;

// Each pair describes the ink and accent faces of a single particle sculpture.
const faces: Record<Milestone, [string, string]> = {
  School: [
    `M323 135Q240 73 105 93V308Q235 288 323 353Q411 288 541 308V93Q406 73 323 135Z
     M307 152Q230 105 132 116V278Q234 269 307 311Z
     M339 152Q416 105 514 116V278Q412 269 339 311Z
     M66 124H84V332Q218 313 309 369H337Q428 313 562 332V124H580V353Q438 334 345 389H301Q208 334 66 353Z`,
    "M400 111L454 99V241L427 216L400 250Z",
  ],
  "Higher Secondary": [
    [0, 60, -60].map(angle => {
      const radians = angle * Math.PI / 180;
      const dx = 213 * Math.cos(radians);
      const dy = 213 * Math.sin(radians);
      return `M${320 - dx} ${230 - dy}a213 77 ${angle} 1 0 ${2 * dx} ${2 * dy}a213 77 ${angle} 1 0 ${-2 * dx} ${-2 * dy}`;
    }).join(" "),
    "M365 230a45 45 0 1 1 -90 0a45 45 0 1 1 90 0",
  ],
  Engineering: [
    `M42 176L320 58L598 176L320 294Z
     M155 252L320 323L485 252V328Q320 433 155 328Z`,
    "M301 171L332 162L532 227V314L549 369H497L514 314V240Z",
  ],
  Internship: [
    `M135 72H513Q538 72 538 97V331H110V97Q110 72 135 72Z
     M140 101V303H508V101Z
     M49 352H599Q589 387 546 387H102Q59 387 49 352Z`,
    "M218 125L314 201L218 277V232L260 201L218 170Z M325 240H432V271H325Z",
  ],
  "Software Engineer": [
    `M230 98L62 205V253L230 362V297L112 229L230 161Z
     M420 98L588 205V253L420 362V297L538 229L420 161Z`,
    "M358 51H416L291 407H233Z",
  ],
};

function sample(milestone: Milestone, displayWidth: number) {
  const mask = document.createElement("canvas");
  mask.width = width;
  mask.height = height;
  const ctx = mask.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  const [ink, accent] = faces[milestone];
  if (milestone === "Higher Secondary") {
    ctx.lineWidth = 17;
    ctx.stroke(new Path2D(ink));
  } else {
    ctx.fill(new Path2D(ink), "evenodd");
  }
  ctx.fillStyle = "red";
  ctx.fill(new Path2D(accent));

  // Sample only occupied pixels. Red marks the accent, independent of the site theme.
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const occupied: number[] = [];
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] > 128) occupied.push(i / 4);
  }
  if (!occupied.length) return [];
  const random = Math.random;
  const depth = milestone === "Software Engineer" ? 23 : 10;
  // Keep similar ink coverage with fewer, slightly larger grains on small screens.
  const density = Math.min(1, Math.max(.4, displayWidth / width));
  const grainScale = 1 / Math.sqrt(density);
  const points = Array.from({ length: Math.round(18000 * density) }, () => {
    const pixel = occupied[Math.floor(random() * occupied.length)];
    const z = random() ** 3;
    const x = pixel % width + (z - .35) * depth;
    const y = Math.floor(pixel / width) - (z - .35) * depth;
    // A few loose grains peel away from the lower left edge.
    const drift = random() ** 12 * (1 - x / width) * (y / height);
    const spread = 2 + random() ** 6 * 15 + drift * 75;
    return {
      x: x - drift * 225 + (random() - .5) * spread,
      y: y + drift * 155 + (random() - .5) * spread,
      size: (.95 + random() * 1.55) * (1 - z * .36) * grainScale,
      accent: pixels[pixel * 4] > 128,
      delay: random() * .2 + x / width * .12,
      dx: (random() - .5) * 185,
      dy: (random() - .5) * 145,
    };
  });
  return points.sort((a, b) => Number(a.accent) - Number(b.accent));
}

export function JourneyParticles({ milestone }: Pick<TimelineItem, "milestone">) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const visible = useInView(canvas, { once: true });
  const reduced = useReducedMotion();
  const current = useRef<{ x: number; y: number }[]>([]);
  const shape = useRef<{ milestone: Milestone; points: ReturnType<typeof sample> } | null>(null);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const prepare = () => {
      if (shape.current?.milestone !== milestone) {
        shape.current = { milestone, points: sample(milestone, element.clientWidth) };
      }
      return shape.current.points;
    };
    if (!visible) {
      if (!window.requestIdleCallback) return;
      const idle = window.requestIdleCallback(prepare);
      return () => window.cancelIdleCallback(idle);
    }
    const ctx = element.getContext("2d");
    if (!ctx) return;
    const changed = !current.current.length || shape.current?.milestone !== milestone;
    const points = prepare();
    const scale = Math.min(element.clientWidth / width, element.clientHeight / height) * devicePixelRatio;
    const resolution = Math.max(1, Math.min(2, scale));
    element.width = Math.round(width * resolution);
    element.height = Math.round(height * resolution);
    ctx.setTransform(resolution, 0, 0, resolution, 0, 0);
    // Snapshot the last rendered frame so fast selections can interrupt a morph.
    const from = current.current;
    const positions = points.map(({ x, y }) => ({ x, y, offsetX: 0, offsetY: 0, vx: 0, vy: 0 }));
    current.current = positions;
    const start = performance.now();
    let previous = start;
    const radius = 98;
    const releaseMs = 240;
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, moved: -Infinity };
    let frame = 0;
    let ink: string;
    let accent: string;
    const draw = (now: number) => {
      const progress = reduced || !changed ? 1 : Math.min(1, (now - start) / 950);
      const dt = Math.min(.05, Math.max(0, (now - previous) / 1000));
      previous = now;
      const follow = 1 - Math.exp(-dt * 34);
      pointer.x += (pointer.targetX - pointer.x) * follow;
      pointer.y += (pointer.targetY - pointer.y) * follow;
      const age = Math.max(0, now - pointer.moved);
      const influence = Math.max(0, 1 - (age / releaseMs) ** 2) ** 2;
      const spring = 24;
      const decay = Math.exp(-spring * dt);
      let settling = false;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = ink;
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (p.accent && !points[i - 1]?.accent) ctx.fillStyle = accent;
        const pos = positions[i];
        pos.x = p.x;
        pos.y = p.y;
        let size = p.size;
        if (progress < 1) {
          const t = Math.max(0, Math.min(1, (progress - p.delay) / .68));
          const ease = t * t * (3 - 2 * t);
          const scatter = 4 * t * (1 - t);
          const origin = from[i];
          const x = origin?.x ?? p.x - 170 + p.dx;
          const y = origin?.y ?? p.y + 100 + p.dy;
          pos.x = x + (p.x - x) * ease + p.dx * scatter;
          pos.y = y + (p.y - y) * ease + p.dy * scatter;
          size *= origin ? 1 - scatter * .34 : ease;
        }
        const dx = pos.x - pointer.x;
        const dy = pos.y - pointer.y;
        const falloff = influence ? Math.max(0, 1 - (dx * dx + dy * dy) / (radius * radius)) : 0;
        const force = influence * falloff * falloff * falloff;
        if (force || pos.offsetX || pos.offsetY || pos.vx || pos.vy) {
          // A critically damped spring preserves momentum through changes of direction.
          const targetX = (dx * 1.45 + p.dx * .12) * force;
          const targetY = (dy * 1.45 + p.dy * .12) * force;
          const stepX = (pos.vx + spring * (pos.offsetX - targetX)) * dt;
          const stepY = (pos.vy + spring * (pos.offsetY - targetY)) * dt;
          pos.offsetX = targetX + (pos.offsetX - targetX + stepX) * decay;
          pos.offsetY = targetY + (pos.offsetY - targetY + stepY) * decay;
          pos.vx = (pos.vx - spring * stepX) * decay;
          pos.vy = (pos.vy - spring * stepY) * decay;
          if (!force && Math.abs(pos.offsetX) + Math.abs(pos.offsetY) < .04 && Math.abs(pos.vx) + Math.abs(pos.vy) < 1) {
            pos.offsetX = pos.offsetY = pos.vx = pos.vy = 0;
          } else {
            pos.x += pos.offsetX;
            pos.y += pos.offsetY;
            settling = true;
          }
        }
        ctx.fillRect(pos.x, pos.y, size, size);
      }
      frame = progress < 1 || influence || settling ? requestAnimationFrame(draw) : 0;
    };
    const interact = (event: PointerEvent) => {
      if (!event.isPrimary) return;
      // Match the centered, object-fit: contain canvas on every screen size.
      const rect = element.getBoundingClientRect();
      const scale = Math.min(rect.width / width, rect.height / height);
      if (!scale) return;
      pointer.targetX = (event.clientX - rect.left - rect.width / 2) / scale + width / 2;
      pointer.targetY = (event.clientY - rect.top - rect.height / 2) / scale + height / 2;
      const now = performance.now();
      if (now - pointer.moved > releaseMs) {
        pointer.x = pointer.targetX;
        pointer.y = pointer.targetY;
      }
      pointer.moved = now;
      if (!frame) previous = now;
      if (!frame) frame = requestAnimationFrame(draw);
    };
    if (!reduced) {
      element.addEventListener("pointermove", interact);
      element.addEventListener("pointerdown", interact);
    }
    // next-themes can update React before the new theme class reaches <html>.
    const repaint = () => {
      const style = getComputedStyle(element);
      ink = style.color;
      accent = style.getPropertyValue("--legacy-accent-signal");
      cancelAnimationFrame(frame);
      draw(performance.now());
    };
    const observer = new MutationObserver(repaint);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    repaint();
    return () => {
      element.removeEventListener("pointermove", interact);
      element.removeEventListener("pointerdown", interact);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [milestone, visible, reduced]);

  return <canvas ref={canvas} className="journey-particles" width={width * 2} height={height * 2} aria-hidden="true" />;
}
