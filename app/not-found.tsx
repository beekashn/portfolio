"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { profile } from "@/lib/site-data";

const reducedMotion = "(prefers-reduced-motion: reduce)";
const openingFrame = "/images/ping/repair/ping-repair-start.webp?v=2";
const repairSprite = "/images/ping/repair/ping-repair.webp?v=2";
const pulseTime = 320;

const neutral = { x: 0, y: 0, reach: 0, blink: 0, wave: 0, wrist: 0 };
type Pose = typeof neutral;

// Trace the glove where it overlaps the plug in the original sprite.
const gloveOutline = "M107 1128 Q104 1044 183 1046 Q210 1044 216 1062 L269 1069 C347 1072 347 1196 265 1196 L217 1196 Q212 1213 184 1211 Q105 1213 107 1128Z";

// Five columns of 288 × 144 visor sprites share the original full-resolution shell.
function drawFrame(canvas: HTMLCanvasElement, sprite: HTMLImageElement, faces: HTMLImageElement, pose: Pose, pulse = -1) {
  const ctx = canvas.getContext("2d");
  if (!ctx || !canvas.height || !sprite.complete || !sprite.naturalWidth) return;
  const { width, height } = canvas;
  const scale = height / 224;
  const { x, y, reach, blink, wave, wrist } = pose;
  const gap = 32 * (1 - reach);
  const lift = Math.sin(Math.PI * Math.max(0, pulse));
  const glove = new Path2D(gloveOutline);

  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, width / 2, 0);
  ctx.translate(x * 4, 98 + y * 5 + 5 * Math.sin(Math.PI * reach) - 9 * lift);
  ctx.rotate(.13 * x - .08 * lift);
  ctx.drawImage(sprite, 0, 0, 1254, 998, -112, -94, 226, 180);

  if (faces.complete && faces.naturalWidth) {
    // Blend neighboring frames within each expression, without fading the shell.
    let index = 10 + 10 * x;
    if (pulse >= 0) index = 30 + 4 * Math.min(1, pulse * 2);
    else if (wave > .05) index = 30 + 4 * wave;
    else if (reach > .2) index = 25 + (reach - .2) * 5;
    else if (blink > 0) index = 21 + blink * 3;
    const first = Math.floor(index);
    const visor = (i: number) => ctx.drawImage(faces,
      (i % 5) * 288, Math.floor(i / 5) * 144, 288, 144, -49.55, -29.07, 97.32, 48.7);
    visor(first);
    if (index > first) {
      ctx.globalAlpha = index - first;
      visor(first + 1);
    }
  }
  ctx.restore();

  for (const side of [1, -1]) {
    ctx.save();
    ctx.setTransform(side * scale, 0, 0, scale, width / 2, 0);
    ctx.lineCap = "round";
    ctx.beginPath();
    const gripY = 178 + (x * side * 8 + y * 5) * (1 - reach);
    const angle = (-.12 + .15 * x * side) * (1 - reach);
    ctx.moveTo(-gap - 14, gripY - 14 * Math.sin(angle));
    ctx.bezierCurveTo(-gap - 70, gripY + 5, -98, 174, -110, 174);
    if (side === 1) {
      ctx.bezierCurveTo(-185, 174, -154, 73, -248, 96);
      ctx.bezierCurveTo(-339, 131, -369, 185, -370, 130);
      ctx.bezierCurveTo(-371, 75, -288, 110, -359, 150);
      ctx.bezierCurveTo(-430, 190, -481, 42, -650, 88);
    } else {
      ctx.bezierCurveTo(-181, 174, -156, 86, -235, 126);
      ctx.bezierCurveTo(-316, 162, -319, 65, -384, 73);
      ctx.bezierCurveTo(-449, 81, -452, 190, -650, 141);
    }
    ctx.lineTo(-width / scale, 110);
    ctx.lineWidth = 10;
    ctx.strokeStyle = pulse >= 0 ? "#0d9488" : "#ab410e";
    ctx.stroke();
    ctx.translate(0, -1);
    ctx.lineWidth = 8;
    ctx.strokeStyle = pulse >= 0 ? "#2dd4bf" : "#f8752c";
    ctx.stroke();
    ctx.translate(0, -1);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#ffffff75";
    ctx.stroke();

    if (pulse >= 0 && pulse < 1) {
      ctx.setLineDash([42, 2000]);
      ctx.lineDashOffset = 42 - pulse * 800;
      ctx.shadowBlur = scale * 8;
      ctx.shadowColor = ctx.strokeStyle = "#bffffa";
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.setTransform(side * scale, 0, 0, scale, width / 2, 0);
    ctx.translate(-gap, gripY);
    ctx.rotate(angle);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-21, -16, 40, 32, [7, 0, 0, 7]);
    ctx.clip();
    if (side === 1) {
      ctx.drawImage(sprite, 328, 1000, 226, 240, -20.14, -20.7, 40.68, 43.2);
    } else {
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, 755, 1000, 170, 240, -5.2, -20.7, 30.6, 43.2);
    }
    ctx.restore();

    const raised = side === -1 ? wave : 0;
    ctx.translate(-25 - 7 * reach - 32 * raised, -12 + 6 * reach - 64 * raised - 10 * lift);
    ctx.rotate(-1.1 + .36 * reach - 1.6 * raised + (side === -1 ? wrist : 0));
    ctx.scale(.2, .2);
    ctx.translate(-217, -1129);
    ctx.clip(glove);
    ctx.drawImage(sprite, 100, 1040, 234, 178, 100, 1040, 234, 178);
    ctx.restore();
  }

  if (pulse >= 0) {
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, width / 2, 178);
    const flash = ctx.createRadialGradient(0, 0, 0, 0, 0, 42);
    flash.addColorStop(0, "#e6ffff");
    flash.addColorStop(.28, "#41ffebbb");
    flash.addColorStop(1, "#41ffeb00");
    ctx.globalAlpha = 1 - pulse * .8;
    ctx.fillStyle = flash;
    ctx.fillRect(-42, -42, 84, 84);
    ctx.restore();
  }
  // Keep the static frame visible until the first successful paint.
  if (canvas.style.backgroundImage !== "none") canvas.style.backgroundImage = "none";
}

const digit = "pointer-events-none relative z-10 bg-linear-to-b from-[#44566b] to-[#0c1524] bg-clip-text text-transparent drop-shadow-[0_.018em_0_#09101b] dark:from-white dark:to-[#bdccdc] dark:drop-shadow-[0_.018em_0_#708197]";

export default function NotFound() {
  preload(openingFrame, { as: "image", fetchPriority: "high" });
  const router = useRouter();
  const sprite = useRef<HTMLImageElement>(null);
  const faces = useRef<HTMLImageElement>(null);
  const cable = useRef<HTMLCanvasElement>(null);
  const guide = useRef<HTMLAnchorElement>(null);
  const poseRef = useRef<Pose>({ ...neutral });
  const [repairing, setRepairing] = useState(false);

  useEffect(() => {
    const bot = sprite.current!;
    const expressions = faces.current!;
    const canvas = cable.current!;
    const link = guide.current!;
    const pose = poseRef.current;
    const motion = matchMedia(reducedMotion);
    const events = new AbortController();
    const { signal } = events;
    const start = performance.now();
    const initial = { ...pose };
    const target = { ...neutral };
    const duration = 300 - 200 * initial.reach;
    let drag: { start: number; distance: number; moved: boolean } | null = null;
    let idleStart: number | null = null;
    let gesture: "inspect" | "wave" | "tug" = "inspect";
    let timer = 0;
    let previous = start;
    let frame = 0;
    let pulse = -1;

    const paint = () => drawFrame(canvas, bot, expressions, pose, pulse);
    const resize = new ResizeObserver(() => {
      const width = Math.round(canvas.clientWidth * devicePixelRatio);
      const height = Math.round(canvas.clientHeight * devicePixelRatio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      paint();
    });
    resize.observe(canvas);
    bot.addEventListener("load", paint, { signal });
    expressions.addEventListener("load", paint, { signal });

    function scheduleIdle(delay: number) {
      if (motion.matches || document.hidden || drag) return;
      timer = window.setTimeout(() => {
        Object.assign(target, neutral);
        idleStart = previous = performance.now();
        frame = requestAnimationFrame(tick);
      }, delay);
    }

    function tick(now: number) {
      frame = 0;
      const elapsed = Math.max(0, now - start);
      const dt = Math.min(40, Math.max(1, now - previous));
      previous = now;
      if (repairing) {
        const t = Math.min(1, elapsed / duration);
        const ease = t * t * (3 - 2 * t);
        pose.x = initial.x * (1 - ease);
        pose.y = initial.y * (1 - ease);
        pose.wave = initial.wave * (1 - ease);
        pose.wrist = initial.wrist * (1 - ease);
        pose.blink = 0;
        pose.reach = initial.reach + (1 - initial.reach) * ease;
        pulse = Math.min(1, (elapsed - duration) / pulseTime);
        paint();
        if (pulse < 1) frame = requestAnimationFrame(tick);
        return;
      }

      if (idleStart !== null) {
        const t = Math.min(1, Math.max(0, now - idleStart) / 1900);
        const arc = Math.sin(Math.PI * t);
        pose.blink = Math.max(0, 1 - Math.abs(t - .91) * 22);
        if (gesture === "inspect") {
          target.x = -.86 * Math.sin(2 * Math.PI * t);
          target.y = .72 * arc;
        } else if (gesture === "wave") {
          target.wave = Math.min(1, arc * 1.55);
          target.wrist = .55 * target.wave * Math.sin(6 * Math.PI * t);
          target.x = -.35 * arc;
          target.y = -.7 * arc;
        } else {
          // Leave a visible gap until the visitor helps.
          target.reach = .56 * arc ** 4;
          if (process.env.NODE_ENV === "development") {
            console.assert(64 * (1 - target.reach) > 20, "Idle tug must leave the pins clear of the socket");
          }
          target.y = .8 * arc;
          target.x = .55 * Math.sin(2 * Math.PI * t) * arc;
        }
        if (t === 1) {
          idleStart = null;
          gesture = gesture === "inspect" ? "wave" : gesture === "wave" ? "tug" : "inspect";
          Object.assign(target, neutral);
        }
      }

      // The time step keeps the response consistent across different refresh rates.
      let moving = false;
      for (const key of ["x", "y", "reach", "wave", "wrist"] as const) {
        const delta = target[key] - pose[key];
        if (Math.abs(delta) < .001 || motion.matches) pose[key] = target[key];
        else {
          pose[key] += delta * (1 - Math.exp(-dt / (drag ? 34 : 85)));
          moving = true;
        }
      }
      paint();
      if (moving || idleStart !== null) frame = requestAnimationFrame(tick);
      else scheduleIdle(2200 + Math.random() * 1500);
    }

    function follow() {
      window.clearTimeout(timer);
      idleStart = null;
      target.wave = target.wrist = 0;
      pose.blink = 0;
      if (!frame) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    function rest() {
      drag = null;
      target.x = target.y = target.reach = 0;
      follow();
    }
    function grab(event: PointerEvent) {
      if (motion.matches || event.button !== 0 || !event.isPrimary) return;
      const { left, width } = link.getBoundingClientRect();
      const side = event.clientX < left + width / 2 ? 1 : -1;
      drag = { start: event.clientX, distance: side * width * .18, moved: false };
      link.setPointerCapture(event.pointerId);
      target.x = -.4 * side;
      target.y = .5;
      target.reach = .18;
      follow();
    }
    function move(event: PointerEvent) {
      if (motion.matches || !event.isPrimary) return;
      if (drag) {
        const delta = event.clientX - drag.start;
        if (Math.abs(delta) < 3 && !drag.moved) return;
        drag.moved = true;
        target.reach = Math.max(0, Math.min(.98, delta / drag.distance));
        target.x = target.y = 0;
      } else {
        if (event.pointerType !== "mouse" || event.buttons) return;
        const { left, top, width } = link.getBoundingClientRect();
        const dx = (event.clientX - left) / width - .5;
        const dy = (event.clientY - top) / width - .5;
        target.x = Math.tanh(dx * 1.4);
        target.y = Math.tanh(dy * 1.6);
        target.reach = .17 * Math.max(0, 1 - Math.hypot(dx, dy - .28) * 1.6);
      }
      follow();
    }
    function release(event: PointerEvent) {
      if (!event.isPrimary || !drag) return;
      // Touch browsers can suppress the click after a horizontal drag.
      if (drag.moved) setRepairing(true);
      drag = null;
    }

    if (repairing) {
      frame = requestAnimationFrame(tick);
      timer = window.setTimeout(() => router.replace("/"), duration + pulseTime);
    } else {
      scheduleIdle(400);
      motion.addEventListener("change", rest, { signal });
      document.addEventListener("visibilitychange", rest, { signal });
      link.addEventListener("focus", () => {
        if (drag || motion.matches || !link.matches(":focus-visible")) return;
        rest();
        gesture = "wave";
        idleStart = performance.now();
      }, { signal });
      link.addEventListener("pointerdown", grab, { signal });
      link.addEventListener("pointerup", release, { signal });
      link.addEventListener("pointercancel", rest, { signal });
      window.addEventListener("pointermove", move, { signal });
      document.documentElement.addEventListener("pointerleave", rest, { signal });
    }
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      resize.disconnect();
      events.abort();
    };
  }, [repairing, router]);

  return (
    <div className="isolate flex min-h-svh flex-col overflow-clip **:focus-visible:outline-2 **:focus-visible:outline-offset-4 **:focus-visible:outline-ring">
      <header className="mx-auto flex min-h-(--header-h) w-full max-w-(--container) items-center justify-between px-(--gutter)">
        <Link href="/" className="inline-flex min-h-11 items-center gap-3 font-(family-name:--font-display) text-lg font-semibold tracking-tight">
          <Image src="/images/portraits/bikash-avatar.webp" alt="" width={28} height={28} className="rounded-full outline outline-offset-2 outline-border-strong" />
          <span>{profile.name}<span className="text-signal-foreground">.</span></span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="my-auto flex flex-col items-center px-4 py-4 text-center [@media(min-height:32rem)]:pb-20">
        <Image ref={faces} src="/images/ping/repair/ping-repair-expressions.webp" alt="" width={1440} height={1008} loading="eager" unoptimized className="hidden" />
        <Image ref={sprite} src={repairSprite} alt="" width={1254} height={1254} loading="eager" unoptimized className="hidden" />
        <div className="relative isolate flex aspect-480/224 h-(--ping-size) items-center justify-between font-(family-name:--font-display) text-(length:--ping-size) leading-none font-semibold [--ping-size:min(44.8vw,41svh,288px)]">
          <div aria-hidden="true" className="pointer-events-none absolute -inset-x-1/2 -inset-y-1/3 -z-10 bg-[radial-gradient(var(--border-strong)_1px,transparent_1px)] bg-size-[20px_20px] mask-[radial-gradient(ellipse,black_15%,transparent_70%)] opacity-60" />
          <div aria-hidden="true" className={`pointer-events-none absolute left-1/2 aspect-square h-[200%] -translate-x-1/2 ${!repairing ? "bg-[radial-gradient(#fa8d391f,transparent_66%)]" : "bg-[radial-gradient(#19e5cf40,transparent_66%)]"}`} />
          <canvas
            ref={cable}
            aria-hidden="true"
            style={{ backgroundImage: `url(${openingFrame})` }}
            className="pointer-events-none absolute left-1/2 h-full w-screen -translate-x-1/2 bg-size-[auto_100%] bg-center bg-no-repeat"
          />
          <span aria-hidden="true" className={digit}>4</span>
          <Link
            ref={guide}
            href="/"
            replace
            prefetch
            draggable={false}
            data-no-click-spark
            aria-label="Connect Ping’s cable and go home"
            className="absolute inset-x-0 mx-auto size-(--ping-size) cursor-grab touch-pan-y rounded-[26%] select-none active:cursor-grabbing [&>span]:pointer-events-none"
            onNavigate={event => {
              if (!sprite.current?.complete || !sprite.current.naturalWidth || matchMedia(reducedMotion).matches) return;
              event.preventDefault();
              setRepairing(true);
            }}
          >
            <span aria-hidden="true" className="absolute inset-x-[23%] bottom-[1%] h-[4%] rounded-[100%] bg-slate-950/20 blur-sm dark:bg-black/50" />
          </Link>
          <span aria-hidden="true" className={digit}>4</span>
        </div>
        <h1 className="mt-5 text-[clamp(2.25rem,4.7vw,4rem)] tracking-[-.045em]">
          <span className="sr-only">404 — </span>Page not found
        </h1>
        <p role="status" className="mt-3 min-h-[2lh] max-w-[29ch] text-balance text-subtle sm:min-h-lh sm:max-w-none sm:text-lg">
          {!repairing ? "Tap Ping or drag the plugs together to go home." : "Reconnecting…"}
        </p>
      </main>
    </div>
  );
}
