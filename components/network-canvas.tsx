"use client";

import { useEffect, useRef } from "react";

type NetworkNode = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  phase: number;
  opacity: number;
};

type NetworkPulse = {
  x: number;
  y: number;
  tx: number;
  ty: number;
  t: number;
  color: string;
};

export type NetworkCanvasProps = {
  className?: string;
  colors?: string[];
  nodeCount?: number;
  connectDistance?: number;
  nodeMinRadius?: number;
  nodeMaxRadius?: number;
  nodeOpacityMin?: number;
  nodeOpacityMax?: number;
  velocity?: number;
  lineOpacity?: number;
  lineWidth?: number;
  pulseChance?: number;
  maxPulses?: number;
  pulseSpeed?: number;
  pulseRadius?: number;
  pulseOpacity?: number;
  pulseBlur?: number;
  glowStrength?: number;
  glowBlurFactor?: number;
  mouseRadius?: number;
  mouseGlowOpacity?: number;
  mouseGlowScale?: number;
  mouseGlowBlur?: number;
  enableMouseInteraction?: boolean;
  timeStep?: number;
};

const DEFAULT_COLORS = ["#c87d2e", "#3f9e8a", "#ffffff"];

export function NetworkCanvas({
  className,
  colors = DEFAULT_COLORS,
  nodeCount = 52,
  connectDistance = 148,
  nodeMinRadius = 1.2,
  nodeMaxRadius = 4,
  nodeOpacityMin = 0.45,
  nodeOpacityMax = 1,
  velocity = 0.42,
  lineOpacity = 0.32,
  lineWidth = 0.7,
  pulseChance = 0.0004,
  maxPulses = 28,
  pulseSpeed = 0.022,
  pulseRadius = 2.4,
  pulseOpacity = 0.9,
  pulseBlur = 6,
  glowStrength = 0.3,
  glowBlurFactor = 3.5,
  mouseRadius = 110,
  mouseGlowOpacity = 0.55,
  mouseGlowScale = 2.2,
  mouseGlowBlur = 14,
  enableMouseInteraction = true,
  timeStep = 0.016,
}: NetworkCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasEl = ref.current;
    if (!canvasEl) return;

    const context = canvasEl.getContext("2d");
    if (!context) return;

    const canvas: HTMLCanvasElement = canvasEl;
    const ctx: CanvasRenderingContext2D = context;

    let width = 0;
    let height = 0;
    let raf = 0;
    let time = 0;
    let running = false;
    let inView = true;
    let nodes: NetworkNode[] = [];
    let pulses: NetworkPulse[] = [];
    let mouse = { x: -9999, y: -9999 };

    const palette = colors.length > 0 ? colors : DEFAULT_COLORS;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const connectDistanceSq = connectDistance * connectDistance;

    function spawn() {
      nodes = Array.from({ length: nodeCount }, (_, index) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * velocity,
        vy: (Math.random() - 0.5) * velocity,
        r: Math.random() * (nodeMaxRadius - nodeMinRadius) + nodeMinRadius,
        color: palette[index % palette.length],
        phase: Math.random() * Math.PI * 2,
        opacity:
          Math.random() * (nodeOpacityMax - nodeOpacityMin) + nodeOpacityMin,
      }));
      pulses = [];
    }

    function resize() {
      const nextWidth = canvas.offsetWidth;
      const nextHeight = canvas.offsetHeight;
      if (nextWidth === width && nextHeight === height) return;

      // Render at device pixel ratio (capped) so lines stay crisp on HiDPI.
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = nextWidth;
      height = nextHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      spawn();
      if (!running) render();
    }

    // Soft glow without shadowBlur (which is very expensive on canvas).
    function glowDot(x: number, y: number, r: number, color: string, alpha: number, spread: number) {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha * 0.18;
      ctx.beginPath();
      ctx.arc(x, y, r * spread, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    function step() {
      time += timeStep;
      for (const node of nodes) {
        node.x += node.vx;
        node.y += node.vy;
        if (node.x < 0 || node.x > width) node.vx *= -1;
        if (node.y < 0 || node.y > height) node.vy *= -1;
      }
    }

    function render() {
      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = lineWidth;

      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy;
          if (distSq >= connectDistanceSq) continue;

          const distance = Math.sqrt(distSq);
          ctx.globalAlpha = (1 - distance / connectDistance) * lineOpacity;
          ctx.strokeStyle = a.color;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();

          if (running && Math.random() < pulseChance && pulses.length < maxPulses) {
            pulses.push({ x: a.x, y: a.y, tx: b.x, ty: b.y, t: 0, color: a.color });
          }
        }
      }

      pulses = pulses.filter((pulse) => {
        pulse.t += pulseSpeed;
        if (pulse.t > 1) return false;
        const px = pulse.x + (pulse.tx - pulse.x) * pulse.t;
        const py = pulse.y + (pulse.ty - pulse.y) * pulse.t;
        glowDot(px, py, pulseRadius, pulse.color, (1 - pulse.t) * pulseOpacity, 1 + pulseBlur / 3);
        return true;
      });

      for (const node of nodes) {
        const pulseValue = Math.sin(time * 2 + node.phase) * glowStrength + 0.7;

        if (enableMouseInteraction) {
          const mouseDistance = Math.hypot(mouse.x - node.x, mouse.y - node.y);
          if (mouseDistance < mouseRadius) {
            ctx.fillStyle = node.color;
            ctx.globalAlpha = (1 - mouseDistance / mouseRadius) * mouseGlowOpacity * 0.5;
            ctx.beginPath();
            ctx.arc(node.x, node.y, node.r * mouseGlowScale + mouseGlowBlur / 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        glowDot(node.x, node.y, node.r, node.color, node.opacity * pulseValue, 1 + glowBlurFactor / 2);
      }

      ctx.globalAlpha = 1;
    }

    function frame() {
      step();
      render();
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (running || reducedMotion) return;
      running = true;
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    function syncPlayback() {
      if (inView && !document.hidden) start();
      else stop();
    }

    function handleMouseMove(event: MouseEvent) {
      const rect = canvas.getBoundingClientRect();
      mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }

    function handleMouseLeave() {
      mouse = { x: -9999, y: -9999 };
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    // Stop animating when the canvas is scrolled offscreen.
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    });
    intersectionObserver.observe(canvas);
    document.addEventListener("visibilitychange", syncPlayback);

    if (enableMouseInteraction) {
      canvas.addEventListener("mousemove", handleMouseMove);
      canvas.addEventListener("mouseleave", handleMouseLeave);
    }

    resize();
    render();
    syncPlayback();

    return () => {
      stop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [
    colors,
    connectDistance,
    enableMouseInteraction,
    glowBlurFactor,
    glowStrength,
    lineOpacity,
    lineWidth,
    maxPulses,
    mouseGlowBlur,
    mouseGlowOpacity,
    mouseGlowScale,
    mouseRadius,
    nodeCount,
    nodeMaxRadius,
    nodeMinRadius,
    nodeOpacityMax,
    nodeOpacityMin,
    pulseBlur,
    pulseChance,
    pulseOpacity,
    pulseRadius,
    pulseSpeed,
    timeStep,
    velocity,
  ]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={["absolute inset-0 h-full w-full opacity-40", className]
        .filter(Boolean)
        .join(" ")}
    />
  );
}
