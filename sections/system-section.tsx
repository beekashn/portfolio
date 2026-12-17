import { SectionReveal } from "@/components/section-reveal";
import { SystemMap } from "@/components/system-map";
import "./system-section.css";

export function SystemSection() {
  return (
    <SectionReveal>
      <section id="system" className="bg-secondary" aria-labelledby="system-title">
        <div className="system-layout mx-auto max-w-(--container) px-(--gutter)">
          <header data-reveal>
            <p className="system-eyebrow">
              <span className="text-signal">02</span> / Architecture simulation
            </p>
            <h2 id="system-title">How my work fits together.</h2>
          </header>
          <SystemMap labelledBy="system-title" />
        </div>
      </section>
    </SectionReveal>
  );
}
