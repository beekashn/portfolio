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

if (process.env.NODE_ENV === "development") {
  const loop = traceLoop(50, 0);
  const line = traceLoop(0, 0);
  const angles = Array.from({ length: 16 }, (_, i) => (i + 1) * Math.PI / 8);
  console.assert(angles.some(a => loop(50 * Math.cos(a), 50 * Math.sin(a)) === 1), "Circle triggers a spin.");
  console.assert([80, 0, 80, 0].every(x => !line(x, 0)), "Straight drags never spin.");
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
