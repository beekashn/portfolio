import Image from "next/image";
import { SectionReveal } from "@/components/section-reveal";
import { serviceCards, stats } from "@/lib/site-data";

export function AboutSection() {
  return (
    <SectionReveal>
      <section id="about" className="scroll-mt-(--header-h) bg-secondary pt-(--section-gap) pb-(--section-gap-s)" aria-labelledby="about-title">
        <div className="mx-auto w-full max-w-(--container) px-(--gutter)">
          <div className="grid grid-cols-12 gap-x-(--gap-columns) gap-y-12">
            <figure data-reveal className="relative col-span-full m-0 self-start min-[40.001rem]:col-span-6 min-[60.001rem]:col-span-5">
              <div className="relative aspect-square overflow-hidden rounded-lg bg-muted outline-1 -outline-offset-1 outline-border [&_img]:object-cover [&_img]:object-[50%_22%]">
                <Image
                  src="/bikash.png"
                  alt="Portrait of Er. Bikash Basaula"
                  fill
                  sizes="(min-width: 60rem) 40vw, (min-width: 40rem) 50vw, 100vw"
                />
              </div>
              <figcaption className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 font-(family-name:--font-display) text-sm leading-[1.4] font-medium">
                <span className="text-foreground">Er. Bikash Basaula</span>
                <span aria-hidden="true" className="text-muted-foreground">·</span>
                <span className="text-foreground">Software Engineer</span>
              </figcaption>
            </figure>

            <div className="col-span-full flex flex-col gap-5 min-[60.001rem]:col-span-6 min-[60.001rem]:col-start-7">
              <h2 id="about-title" data-reveal>
                Backends that are easy to trust.
              </h2>
              <p data-reveal className="max-w-[54ch] text-(length:--text-lead) leading-[1.55] text-subtle">
                I build clear, secure backend services with Node.js, TypeScript, PostgreSQL, and Redis. I focus on
                systems that are easy to maintain, trace, and scale.
              </p>

              <ul className="list-none [&_li]:flex [&_li]:items-start [&_li]:gap-3 [&_li]:border-t [&_li]:border-border [&_li]:py-4 [&_svg]:mt-0.5 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-system [&_h3]:text-base [&_h3]:font-semibold [&_p]:mt-1 [&_p]:text-sm [&_p]:text-subtle">
                {serviceCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <li key={card.title} data-reveal>
                      <Icon aria-hidden="true" />
                      <div>
                        <h3>{card.title}</h3>
                        <p>{card.description}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <dl className="grid grid-cols-3 gap-3 border-t border-foreground pt-4 min-[60.001rem]:mt-auto [&>div]:flex [&>div]:min-w-0 [&>div]:flex-col-reverse [&_dd]:m-0 [&_dd]:font-(family-name:--font-display) [&_dd]:text-(length:--text-title) [&_dd]:font-semibold [&_dd]:tabular-nums [&_dt]:text-sm [&_dt]:text-muted-foreground" data-reveal>
                {stats.map((stat) => (
                  <div key={stat.label}>
                    <dt>{stat.label}</dt>
                    <dd>{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>
    </SectionReveal>
  );
}
