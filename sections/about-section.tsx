import { SectionHeading } from "@/components/section-heading";
import { SectionReveal } from "@/components/section-reveal";
import { serviceCards } from "@/lib/site-data";

export function AboutSection() {
  return (
    <SectionReveal>
      <section id="about" className="relative scroll-mt-20 py-8 sm:py-12">
        <div className="relative grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <div className="space-y-6">
            <SectionHeading
              eyebrow="About Me"
              title="Backends that are easy to trust."
              description="I'm a backend engineer at DataInsight, working mainly with Node.js, TypeScript, PostgreSQL, and Redis. I turn loose product requirements into APIs and services that are clear to read, safe to change, and simple to run."
            />
            <p data-reveal className="max-w-xl text-sm leading-7 text-muted-foreground sm:text-base font-serif">
              Good backend work is mostly invisible: requests stay fast, failures are easy to trace, and the next engineer
              can follow the code without a walkthrough. That&apos;s the standard I hold my work to, from the first schema
              to the last deploy.
            </p>
          </div>

          <div className="grid gap-4">
            {serviceCards.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.title}
                  data-reveal
                  className="group relative flex gap-5 rounded-[1.8rem] bg-card/60 p-5 ring-1 ring-border/45 transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <div className="absolute left-0 top-1/2 hidden h-px w-10 -translate-x-6 -translate-y-1/2 bg-linear-to-r from-transparent via-primary/40 to-transparent lg:block" />
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/15 transition-colors group-hover:bg-primary/15">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-display font-semibold tracking-tight">{card.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground font-serif">{card.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </SectionReveal>
  );
}
