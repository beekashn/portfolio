import { Briefcase, GraduationCap } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { SectionReveal } from "@/components/section-reveal";
import { education, experience, type TimelineItem } from "@/lib/site-data";

function Ledger({ title, items, icon: Icon }: { title: string; items: TimelineItem[]; icon: React.ElementType }) {
  return (
    <div data-reveal className="[&+div]:mt-16 [&_ol]:list-none [&_ol]:border-t [&_ol]:border-foreground">
      <h3 className="flex items-center gap-3 pb-4 font-semibold [&_svg]:size-5 [&_svg]:text-system">
        <Icon aria-hidden="true" />
        {title}
      </h3>
      <ol>
        {items.map((item) => (
          <li key={`${title}-${item.title}`} className="grid grid-cols-12 gap-x-(--gap-columns) gap-y-3 border-b border-border-strong py-6">
            <p className="col-span-full font-(family-name:--font-display) text-base leading-[1.4] font-medium text-subtle tabular-nums min-[60.001rem]:col-span-3">{item.period}</p>
            <div className="col-span-full min-[60.001rem]:col-span-4 min-[60.001rem]:col-start-4 [&_h4]:text-lg [&_h4]:font-semibold [&_p]:mt-1 [&_p]:text-sm [&_p]:text-muted-foreground">
              <h4>{item.title}</h4>
              <p>{item.meta}</p>
            </div>
            <div className="col-span-full grid gap-3 text-subtle min-[60.001rem]:col-span-5 min-[60.001rem]:col-start-8 [&_ul]:grid [&_ul]:list-none [&_ul]:gap-2 [&_li]:grid [&_li]:grid-cols-[20px_minmax(0,1fr)] [&_li]:text-sm [&_li]:leading-[1.55] [&_li]:before:mt-[.75em] [&_li]:before:h-px [&_li]:before:w-2 [&_li]:before:bg-system [&_li]:before:content-['']">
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
      <section id="journey" className="scroll-mt-(--header-h) pt-(--section-gap)" aria-labelledby="journey-title">
        <div className="mx-auto w-full max-w-(--container) px-(--gutter)">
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
