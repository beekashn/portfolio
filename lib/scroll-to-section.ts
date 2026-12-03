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

  // Spacing below the fixed header comes from each section's `scroll-mt-*`
  // class, which both Lenis and native scrollIntoView respect.
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(section);
    return;
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  section.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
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
