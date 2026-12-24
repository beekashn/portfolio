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

export function throwPath(x: number, y: number, vx: number, vy: number, width: number, height: number, edge: number) {
  const speed = Math.hypot(vx, vy);
  if (speed < .65 || Math.min(width, height) <= edge * 2) return [];
  const limit = Math.min(1, 2.8 / speed);
  vx *= limit;
  vy *= limit;
  const frames = [{ left: x, top: y }];
  // Integrate at fixed 16ms steps. Gravity eases off as Ping resumes hovering.
  for (let i = 0; i < 75; i++) {
    vx *= .946;
    vy = vy * .946 + .013 * (1 - i / 75) ** 2;
    x += vx * 16;
    y += vy * 16;
    if (x < edge || x > width - edge) {
      x = Math.max(edge, Math.min(width - edge, x));
      vx *= -.55;
    }
    if (y < edge || y > height - edge) {
      y = Math.max(edge, Math.min(height - edge, y));
      vy *= -.55;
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
  const bounce = throwPath(255, 80, 2, -1, 320, 480, 40);
  console.assert(bounce[2].left < bounce[1].left && bounce.every(({ left, top }) =>
    left >= 40 && left <= 280 && top >= 40 && top <= 440), "Ping rebounds inside the viewport.");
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
