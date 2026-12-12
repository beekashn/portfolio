import { ArrowUpRight } from "lucide-react";
import { SectionReveal } from "@/components/section-reveal";
import { education, experience, type TimelineItem } from "@/lib/site-data";
import "./experience-section.css";

function EntryDetails({ item }: { item: TimelineItem }) {
  if (!item.bullets.length) return null;
  return (
    <details className="journey-details">
      <summary>Read more <ArrowUpRight aria-hidden="true" /></summary>
      <ul>{item.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
    </details>
  );
}

export function ExperienceSection() {
  return (
    <SectionReveal>
      <section id="journey" className="journey-showcase scroll-mt-(--header-h) bg-secondary" aria-labelledby="journey-title">
        <div className="mx-auto w-full max-w-(--container) px-(--gutter)">
          <header className="journey-header" data-reveal>
            <div><h2 id="journey-title">Experience and technical growth.</h2><p>Learning through building, collaboration, and study.</p></div>
            <span className="journey-header__marker" aria-hidden="true">2017 — Present</span>
          </header>

          <div className="journey-career" data-reveal>
            <div className="journey-career__label"><h3>Experience</h3><span>Building in practice</span></div>
            <div className="journey-career__entries">
              {experience.map((item, index) => (
                <article key={item.title} className={index === 0 ? "career-entry career-entry--featured" : "career-entry"}>
                  <p className="career-entry__period">{item.period}</p>
                  <h4>{item.title}</h4>
                  <p className="career-entry__place">{item.meta}</p>
                  <p className="career-entry__summary">{item.summary}</p>
                  <EntryDetails item={item} />
                </article>
              ))}
            </div>
          </div>

          <div className="journey-education" data-reveal>
            <div className="journey-education__label"><h3>Education</h3><span>Foundations for the work</span></div>
            <ol>
              {education.map((item) => (
                <li key={item.title}>
                  <article className="education-entry">
                    <p className="education-entry__period">{item.period}</p>
                    <h4>{item.title}</h4>
                    <p className="education-entry__place">{item.meta}</p>
                    <p className="education-entry__summary">{item.summary}</p>
                    <EntryDetails item={item} />
                  </article>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </SectionReveal>
  );
}
