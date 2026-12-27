// Prefer each section's original spot, then look for a gap on the same side.
const stops: Record<string, { landmark: string; x: number; y: (height: number, rem: number) => number }> = {
  home: { landmark: ".hero-actions", x: .90, y: (h, rem) => h - 9 * rem },
  about: { landmark: ".about-eyebrow", x: .08, y: h => .45 * h },
  skills: { landmark: ".skills-layout header", x: .65, y: (h, rem) => Math.max(9 * rem, .19 * h) },
  projects: { landmark: ".projects-layout header", x: .07, y: h => .73 * h },
  journey: { landmark: ".journey-layout header", x: .88, y: (h, rem) => Math.min(.75 * h, h - 11 * rem) },
  contact: { landmark: ".contact-index", x: .21, y: (h, rem) => Math.max(9 * rem, .23 * h) },
  orbit: { landmark: ".vault-orbit-actions", x: .82, y: h => .7 * h },
  rewards: { landmark: ".vault-memory", x: .13, y: h => .64 * h },
};

export const onLeft = (section: string) => stops[section].x < .5;

function overlaps(rect: DOMRect, left: number, right: number, y: number, radius: number) {
  return rect.width > 0 && rect.height > 0 && rect.left < right && rect.right > left
    && rect.top < y + radius && rect.bottom > y - radius;
}

if (process.env.NODE_ENV === "development" && typeof DOMRect !== "undefined") {
  const field = new DOMRect(20, 100, 250, 44);
  console.assert(overlaps(field, 10, 100, 90, 36) && !overlaps(field, 10, 100, 50, 36), "Leave room for form fields.");
}

export function followSection(ping: HTMLElement, section: string) {
  const stop = stops[section];
  const container = document.getElementById(section)!;
  const landmark = container.querySelector(stop.landmark);
  const tip = ping.querySelector<HTMLElement>("#ping-tip")!;
  const guide = ping.querySelector<HTMLElement>(".ping-guide")!;
  const vault = section === "orbit" || section === "rewards";
  const summary = container.querySelector(".vault-summary");
  const skyPanel = container.querySelector("#sky-info");
  const compact = matchMedia("(max-width: 60rem)");
  let frame = 0;

  function place() {
    frame = 0;
    if (document.hidden || ping.hasAttribute("data-placed")) return;
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    const clearance = vault ? Math.max(guide.offsetHeight, tip.offsetHeight) / 2 + 12 : 0;
    let mobileY: number | undefined;
    if (compact.matches && landmark) {
      const bottom = landmark.getBoundingClientRect().bottom;
      const gap = vault ? Math.max(48, clearance) : 38;
      mobileY = section === "home" ? Math.max(bottom + 48, height - 142 - window.scrollY) : bottom + gap;
      if (mobileY < 108 || mobileY > height - Math.max(54, gap) || container.querySelector("input:focus,textarea:focus")) {
        ping.toggleAttribute("data-docked", true);
        return;
      }
    }
    const obstacles = Array.from(container.querySelectorAll(
      "h1,h2,h3,p,dl,a,button,input,textarea,.skills-keys label[data-near=true],.contact-note,.project-details",
    )).filter(node => !node.closest('[inert],.sr-only,#sky-info,.hero-sun[data-visible="false"],.vault-stop')).map(node => node.getBoundingClientRect());
    const pack = ping.querySelector(".ping-pack:enabled");
    if (pack) obstacles.push(pack.getBoundingClientRect());
    if (section === "contact") {
      const footer = document.querySelector(".contact-footer");
      if (footer) obstacles.push(footer.getBoundingClientRect());
    }
    if (mobileY !== undefined) {
      const y = mobileY;
      if (skyPanel?.matches('[data-open="true"]')) obstacles.push(skyPanel.getBoundingClientRect());
      ping.style.setProperty("--mobile-y", `${y}px`);
      ping.toggleAttribute("data-docked", obstacles.some(rect => overlaps(rect, 8, width - 8, y, 34)));
      return;
    }

    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const radius = Math.max(4 * rem, 58, clearance);
    const left = onLeft(section);
    const preferred = Math.min(Math.max(80 + radius, stop.y(height, rem)), height - radius - 8);
    const edge = left ? radius : width - radius;
    const reach = radius + (vault ? Math.max(14 * rem, tip.offsetWidth + 8) : 14 * rem);
    const rows = [preferred, 90 + radius, height * .4, height * .6, height - radius - 12];
    if (vault && landmark) {
      const { top, bottom } = landmark.getBoundingClientRect();
      rows.push(bottom + radius, top - radius);
    }
    if (summary) {
      const bounds = summary.getBoundingClientRect();
      obstacles.push(bounds);
      rows.push(bounds.top - radius);
    }
    let best = Infinity;
    let x = edge, y = preferred;
    for (const cx of [stop.x * width, edge]) {
      for (const cy of rows) {
        if (cy < 72 + radius || cy > height - radius) continue;
        let cost = Math.hypot(cx - stop.x * width, cy - preferred);
        for (const rect of obstacles) {
          if (overlaps(rect, cx - radius, cx + radius, cy, radius)) cost += height * 10;
          else if (overlaps(rect, cx - (left ? 0 : reach), cx + (left ? reach : 0), cy, radius)) cost += height;
        }
        if (cost < best) {
          best = cost;
          x = cx;
          y = cy;
        }
      }
    }
    ping.removeAttribute("data-docked");
    ping.style.setProperty("--route-x", `${x}px`);
    ping.style.setProperty("--route-y", `${y}px`);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(place);
  }
  const observer = new ResizeObserver(schedule);
  observer.observe(container);
  if (landmark) observer.observe(landmark);
  if (vault) observer.observe(tip);
  if (skyPanel) observer.observe(skyPanel);
  place();
  document.addEventListener("visibilitychange", schedule);
  const events = ["scroll", "resize", "focusin", "focusout", "click"];
  for (const event of events) window.addEventListener(event, schedule, { passive: true });
  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", schedule);
    cancelAnimationFrame(frame);
    for (const event of events) window.removeEventListener(event, schedule);
  };
}
