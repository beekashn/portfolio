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

  const header = document.querySelector<HTMLElement>("[data-site-header]");
  const headerHeight = header?.getBoundingClientRect().height ?? 0;
  const paddingTop = Number.parseFloat(window.getComputedStyle(section).paddingTop) || 0;
  const target = Math.max(0, section.getBoundingClientRect().top + window.scrollY + paddingTop - headerHeight - 24);
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(target);
    return;
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: target, behavior: reduce ? "auto" : "smooth" });
}

export function scrollToTop() {
  clearHash();

  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(0);
    return;
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}
