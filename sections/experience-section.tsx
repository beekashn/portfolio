import { Briefcase, GraduationCap } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { SectionReveal } from "@/components/section-reveal";
import { education, experience, type TimelineItem } from "@/lib/site-data";

function Ledger({ title, items, icon: Icon }: { title: string; items: TimelineItem[]; icon: React.ElementType }) {
  return (
    <div data-reveal className="ledger">
      <h3 className="ledger__title">
        <Icon aria-hidden="true" />
        {title}
      </h3>
      <ol>
        {items.map((item) => (
          <li key={`${title}-${item.title}`} className="entry">
            <p className="entry__period">{item.period}</p>
            <div className="entry__role">
              <h4>{item.title}</h4>
              <p>{item.meta}</p>
            </div>
            <div className="entry__notes">
              <p>{item.summary}</p>
              {item.bullets.length > 0 && (
                <ul>
                  {item.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ExperienceSection() {
  return (
    <SectionReveal>
      <section id="journey" className="section" aria-labelledby="journey-title">
        <div className="container">
          <SectionHeading
            id="journey-title"
            title="Experience and technical growth."
            description="Professional work, early engineering experience, and formal study all shape how I design software today."
          />
          <Ledger title="Experience" items={experience} icon={Briefcase} />
          <Ledger title="Education" items={education} icon={GraduationCap} />
        </div>
      </section>
    </SectionReveal>
  );
}
