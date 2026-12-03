export function scrollToSection(id: string) {
  const section = document.getElementById(id);
  if (!section) return;

  if (window.location.hash) {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }

  section.scrollIntoView({ behavior: "smooth" });
}
