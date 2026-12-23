import { getLenis } from "@/lib/lenis";

function clearHash() {
  if (window.location.hash) {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }
}

export function scrollToSection(id: string) {
  const section = document.getElementById(id);
  if (!section) return;

  clearHash();

  const target = section.getBoundingClientRect().top + window.scrollY;
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(target);
    return;
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: target, behavior: reduce ? "auto" : "smooth" });
}

export function scrollToTop(duration?: number) {
  clearHash();

  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(0, duration ? { duration, easing: t => t * t * (3 - 2 * t) } : undefined);
    return;
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}
