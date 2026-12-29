import { REDUCED_MOTION } from "@/lib/gsap";
import { pingSheet } from "@/lib/ping-sheets";

// 9 × 20 atlas. The first five rows track the pointer, the next five blink.
export function poses(firstRow: number, length: number) {
  return Array.from({ length }, (_, i) => ({
    backgroundPosition: `${(i % 9) * 100 / 8}% ${(firstRow + Math.floor(i / 9)) * 100 / 19}%`,
    easing: "step-end",
  }));
}

export const wave = poses(10, 36);

export function lookAtPointer(ping: HTMLElement, x: number, y: number) {
  ping.style.setProperty("--col", String(Math.round(4 + 4 * Math.tanh(x / window.innerWidth * 2))));
  ping.style.setProperty("--row", String(Math.round(2 + 2 * Math.tanh(y / window.innerHeight * 3))));
}

const decodedReactions = new Map<string, Promise<HTMLImageElement>>();

function loadReactions(src: string) {
  if (!decodedReactions.has(src)) {
    const sheet = new Image();
    sheet.src = src;
    decodedReactions.set(src, sheet.decode().then(() => sheet, error => {
      decodedReactions.delete(src);
      throw error;
    }));
  }
  return decodedReactions.get(src)!;
}

const reactionStarts = { surprised: 0, puzzled: 8, stretch: 16, glow: 24, squint: 28 };

export function reaction(name: keyof typeof reactionStarts) {
  const start = reactionStarts[name];
  const count = start >= 24 ? 4 : 8;
  return Array.from({ length: count }, (_, i) => ({
    backgroundSize: "800% 400%",
    backgroundPosition: `${((start + i) % 8) * 100 / 7}% ${Math.floor(start / 8) * 100 / 3}%`,
    easing: "step-end",
  }));
}

export function playPingPose(bot: HTMLElement, frames: Keyframe[], duration: number, iterations = 1) {
  if (document.hidden || window.matchMedia(REDUCED_MOTION).matches) return;
  bot.getAnimations().find(animation => animation.id === "ping-pose")?.cancel();
  const timing = { duration, iterations, direction: "alternate", id: "ping-pose" } as const;
  if (!frames[0]?.backgroundSize) return bot.animate(frames, timing);

  // Keep the normal sprite visible while the reaction sheet loads. A drop can cancel this pose.
  const pose = bot.animate([], timing);
  pose.pause();
  loadReactions(pingSheet("reactions", bot.closest<HTMLElement>("[data-finish]")?.dataset.finish)).then(sheet => {
    if (pose.playState === "idle") return;
    (pose.effect as KeyframeEffect).setKeyframes(frames.map(frame => ({
      ...frame, backgroundImage: `url("${sheet.src}")`,
    })));
    pose.play();
  }, () => pose.cancel());
  return pose;
}

export function dragPose(bot: HTMLElement) {
  return playPingPose(bot, reaction("surprised"), 320, Infinity);
}

export function spinPing(guide: HTMLElement, spin: number) {
  if (spin && !window.matchMedia(REDUCED_MOTION).matches) {
    guide.animate({ rotate: ["0deg", `${spin}turn`] }, { duration: 620, easing: "ease-in-out" });
  }
}

export function bouncePing(guide: HTMLElement, offset = 0) {
  if (window.matchMedia(REDUCED_MOTION).matches) return;
  return guide.animate({ translate: [`0 ${offset}px`, "0 4px", "0 -6px", "0 1px", "0 0"] }, { duration: 390, easing: "ease-out" });
}

// Accumulate signed turns so dragging back and forth doesn't count as a circle.
export function traceLoop(startX: number, startY: number) {
  let x = startX, y = startY, turn = 0, reach = 0;
  let previous: number | undefined;
  return (nextX: number, nextY: number) => {
    if (Math.hypot(nextX - x, nextY - y) < 8) return 0;
    const angle = Math.atan2(nextY - y, nextX - x);
    if (previous !== undefined) {
      const delta = angle - previous;
      if (Math.cos(delta) < -.8) turn = 0;
      else turn += Math.atan2(Math.sin(delta), Math.cos(delta));
    }
    previous = angle;
    x = nextX;
    y = nextY;
    const distance = Math.hypot(x - startX, y - startY);
    reach = Math.max(reach, distance);
    if (reach < 48 || distance > reach * .32 || Math.abs(turn) < Math.PI * 1.55) return 0;
    const direction = Math.sign(turn);
    turn = 0;
    return direction;
  };
}

// Sample the last part of a drag so a pause before release still gives a precise drop.
export function trackThrow(x: number, y: number, time: number) {
  let vx = 0, vy = 0;
  return (nextX: number, nextY: number, now: number) => {
    const dt = now - time;
    if (dt > 0) {
      const weight = 1 - Math.exp(-dt / 35);
      vx += ((nextX - x) / Math.max(8, dt) - vx) * weight;
      vy += ((nextY - y) / Math.max(8, dt) - vy) * weight;
      x = nextX;
      y = nextY;
      time = now;
    }
    return { vx, vy };
  };
}

export type Power = "solar" | "float" | "clones";

export function skillMagnet() {
  // Keep the keys in place so their hit areas and keyboard focus never move.
  const icons = Array.from(document.querySelectorAll<HTMLImageElement>(".skills-keys img"))
    .filter(image => Number(getComputedStyle(image.closest("label")!).opacity) > .35)
    .map(image => {
      const box = image.parentElement!.getBoundingClientRect();
      return { image, x: box.left + box.width / 2, y: box.top + box.height / 2 };
    });
  let orbit: typeof icons = [];
  let x = 0, y = 0, frame = 0;
  function spin(now: number) {
    const radius = Math.min(84, innerWidth * .16);
    orbit.forEach((icon, i) => {
      const angle = now / 900 + i * 2 * Math.PI / orbit.length;
      icon.image.style.translate = `${x - icon.x + radius * Math.cos(angle)}px ${y - icon.y + radius * Math.sin(angle)}px`;
    });
    frame = requestAnimationFrame(spin);
  }
  function release() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const { image } of orbit) image.style.removeProperty("translate");
    orbit = [];
  }
  return {
    move(left: number, top: number) {
      x = left;
      y = top;
      if (orbit.length && orbit.some(icon => Math.hypot(x - icon.x, y - icon.y) < 170)) return true;
      release();
      const distance = (icon: typeof icons[number]) => Math.hypot(x - icon.x, y - icon.y);
      orbit = icons.filter(icon => distance(icon) < 135).sort((a, b) => distance(a) - distance(b)).slice(0, 4);
      if (orbit.length) frame = requestAnimationFrame(spin);
      return !!orbit.length;
    },
    release,
  };
}

export function throwPath(x: number, y: number, vx: number, vy: number, width: number, height: number, edge: number, power: Power | null = null) {
  const speed = Math.hypot(vx, vy);
  if (speed < .65 || Math.min(width, height) <= edge * 2) return [];
  const limit = Math.min(1, 2.8 / speed) * (power === "solar" ? 1.4 : 1);
  vx *= limit;
  vy *= limit;
  const frames: { left: number; top: number; portal?: boolean }[] = [{ left: x, top: y }];
  const floating = power === "float";
  const friction = floating ? .967 : .946;
  let canWarp = Math.abs(vx) > 1.35;
  // Integrate at fixed 16ms steps. Gravity eases off as Ping resumes hovering.
  for (let i = 0; i < (floating ? 125 : 75); i++) {
    vx *= friction;
    vy = vy * friction + (floating ? 0 : .013 * (1 - i / 75) ** 2);
    x += vx * 16;
    y += vy * 16;
    if (y < edge || y > height - edge) {
      y = Math.max(edge, Math.min(height - edge, y));
      vy *= -.55;
    }
    if (x < edge || x > width - edge) {
      x = Math.max(edge, Math.min(width - edge, x));
      if (canWarp) {
        // Hide the crossing between the two rims, preserving momentum at the exit.
        frames.push({ left: x, top: y, portal: true }, { left: width - x, top: y, portal: true });
        x = width - x;
        canWarp = false;
        continue;
      }
      vx *= -.55;
    }
    frames.push({ left: x, top: y });
    if (Math.hypot(vx, vy) < .035) break;
  }
  return frames;
}

if (process.env.NODE_ENV === "development") {
  const loop = traceLoop(50, 0);
  const line = traceLoop(0, 0);
  const angles = Array.from({ length: 16 }, (_, i) => (i + 1) * Math.PI / 8);
  console.assert(angles.some(a => loop(50 * Math.cos(a), 50 * Math.sin(a)) === 1), "Circle triggers a spin.");
  console.assert([80, 0, 80, 0].every(x => !line(x, 0)), "Straight drags never spin.");
  const release = trackThrow(0, 0, 0);
  release(80, 0, 30);
  console.assert(release(80, 0, 200).vx < .65, "Pausing cancels a throw.");
  const bounce = throwPath(270, 80, 1, -1, 320, 480, 40);
  console.assert(bounce[2].left < bounce[1].left && bounce.every(({ left, top }) =>
    left >= 40 && left <= 280 && top >= 40 && top <= 440), "Ping rebounds inside the viewport.");
  const rims = throwPath(255, 80, 2, -1, 320, 480, 40).filter(frame => frame.portal);
  console.assert(rims.length === 2 && rims[0].left === 280 && rims[1].left === 40, "A fast throw crosses one portal pair.");
}

export function followScroll(ping: HTMLElement, reduced: MediaQueryList) {
  let y = window.scrollY, time = performance.now();
  let settle: number | undefined;
  function reset() {
    ping.style.removeProperty("--lean");
    ping.style.removeProperty("--drift");
  }
  function lean() {
    const now = performance.now();
    const speed = (window.scrollY - y) / Math.max(12, now - time);
    time = now;
    y = window.scrollY;
    if (document.hidden || reduced.matches || ping.hasAttribute("data-flight") ||
      ping.hasAttribute("data-placed") || ping.hasAttribute("data-docked")) return;
    const amount = Math.round(Math.max(-1, Math.min(1, speed / 2.5)) * 12);
    if (Math.abs(amount) < 2) return;
    const side = ping.dataset.left === "true" ? -1 : 1;
    ping.style.setProperty("--lean", `${side * amount}deg`);
    ping.style.setProperty("--drift", `${-amount}px`);
    window.clearTimeout(settle);
    settle = window.setTimeout(reset, 90);
  }
  window.addEventListener("scroll", lean, { passive: true });
  return () => {
    window.removeEventListener("scroll", lean);
    window.clearTimeout(settle);
    reset();
  };
}
