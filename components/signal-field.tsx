"use client";

import { useEffect, useRef } from "react";

/**
 * The ground behind the hero: a field of characters on an 8 by 16 cell,
 * spread across the whole hero and flowing left to right like request
 * traffic. Streams of characters travel along lanes over a slowly drifting
 * noise field.
 *
 * It moves slowly (a few cells a second) at about 12 fps, only while the
 * hero is on screen, the tab is visible and the page is not being scrolled
 * (so scrolling never competes with it), and under reduced motion it is
 * drawn once and held still. Colours
 * come from the --color-glyph-* tokens, so it follows light and dark.
 */

const RAMP = " .,:;-=+*#";
const CELL_W = 8;
const CELL_H = 16;
const FRAME_MS = 1000 / 12;
/** How long after the last scroll event the field waits before moving again. */
const SCROLL_REST_MS = 180;

function hash(x: number, y: number, seed = 7) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function noise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = smooth(x - xi);
  const v = smooth(y - yi);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function ramp(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return smooth(t);
}

export function SignalField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasEl = ref.current;
    if (!canvasEl) return;
    const context = canvasEl.getContext("2d");
    if (!context) return;
    const canvas: HTMLCanvasElement = canvasEl;
    const ctx: CanvasRenderingContext2D = context;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let tints: string[] = [];
    let face = "monospace";
    let raf = 0;
    let last = 0;
    let time = 0;
    let running = false;
    let inView = true;
    let scrolling = false;
    let scrollTimer = 0;

    function measure() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      // A faint ground: 1.5x at most keeps it crisp enough at a fraction of the pixels.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function readTheme() {
      const styles = getComputedStyle(canvas);
      const tint = (name: string) => styles.getPropertyValue(name).trim();
      tints = [tint("--color-glyph-1"), tint("--color-glyph-2"), tint("--color-glyph-3"), tint("--color-glyph-4")];
      face = tint("--font-code") || "monospace";
    }

    function draw() {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      ctx.font = `12px ${face}`;
      ctx.textBaseline = "top";

      // Group glyphs by tint so the fill colour changes four times, not thousands.
      const buckets: number[][] = [[], [], [], []];
      const cols = Math.ceil(width / CELL_W);
      const rows = Math.ceil(height / CELL_H);
      // The noise drifts right slowly; lane streams travel right faster.
      const drift = time * 0.3;

      for (let r = 0; r < rows; r += 1) {
        const y = r / rows;
        const isLane = hash(r, 3) > 0.66;
        const laneSpeed = 1.5 + hash(r, 5) * 2.5;
        const laneShift = Math.floor(time * laneSpeed);
        // Soft edges top and bottom only; the field spans the full width.
        const vertical = ramp(0.02, 0.12, y) * ramp(0.0, 0.1, 1 - y);

        for (let c = 0; c < cols; c += 1) {
          const field = noise((c - drift) / 14, r / 6 + time * 0.015) * 0.65 + noise((c - drift * 1.6) / 5, r / 2.5) * 0.35;
          let density = field * vertical;
          if (isLane) {
            // A stream: runs of packets moving right along the row.
            const packet = hash(Math.floor((c - laneShift) / 3), r, 19);
            if (packet > 0.55) density += 0.32 * vertical;
          }
          density -= 0.38;
          if (density <= 0) continue;

          const index = Math.min(RAMP.length - 1, 1 + Math.floor(density * 14));
          if (RAMP[index] === " ") continue;

          const tint =
            density > 0.38 && hash(c - laneShift, r, 11) > 0.8 ? 3 : density > 0.26 ? 2 : density > 0.13 ? 1 : 0;
          buckets[tint].push(c, r, index);
        }
      }

      for (let t = 0; t < 4; t += 1) {
        const bucket = buckets[t];
        if (!bucket.length) continue;
        ctx.fillStyle = tints[t];
        for (let i = 0; i < bucket.length; i += 3) {
          ctx.fillText(RAMP[bucket[i + 2]], bucket[i] * CELL_W, bucket[i + 1] * CELL_H);
        }
      }
    }

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      if (now - last < FRAME_MS) return;
      time += Math.min(now - last, 100) / 1000;
      last = now;
      draw();
    }

    function start() {
      if (running || reducedMotion) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    function syncPlayback() {
      if (inView && !document.hidden && !scrolling) start();
      else stop();
    }

    // Hold still while the page scrolls; resume once it comes to rest.
    function onScroll() {
      if (!scrolling) {
        scrolling = true;
        stop();
      }
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        scrolling = false;
        syncPlayback();
      }, SCROLL_REST_MS);
    }

    function refresh() {
      measure();
      readTheme();
      draw();
    }

    const resizeObserver = new ResizeObserver(refresh);
    resizeObserver.observe(canvas);
    // next-themes swaps a class on <html>; repaint in the new tints.
    const themeObserver = new MutationObserver(() => {
      readTheme();
      draw();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    });
    intersectionObserver.observe(canvas);
    document.addEventListener("visibilitychange", syncPlayback);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.fonts?.ready.then(() => {
      readTheme();
      draw();
    });

    refresh();
    syncPlayback();

    return () => {
      stop();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(scrollTimer);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
