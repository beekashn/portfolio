import Image from "next/image";
import { SectionReveal } from "@/components/section-reveal";
import { serviceCards, stats } from "@/lib/site-data";

export function AboutSection() {
  return (
    <SectionReveal>
      <section id="about" className="scroll-mt-(--header-h) pt-(--section-gap)" aria-labelledby="about-title">
        <div className="mx-auto w-full max-w-(--container) px-(--gutter)">
          <div className="grid grid-cols-12 items-start gap-x-(--gap-columns) gap-y-16">
            <figure data-reveal className="col-span-full m-0 min-[40.001rem]:col-span-6 min-[60.001rem]:col-span-5">
              <div className="relative aspect-4/5 overflow-hidden rounded-lg bg-muted outline-1 -outline-offset-1 outline-border [&_img]:object-cover [&_img]:object-[50%_22%]">
                <Image
                  src="/bikash.png"
                  alt="Portrait of Er. Bikash Basaula"
                  fill
                  sizes="(min-width: 60rem) 40vw, (min-width: 40rem) 50vw, 100vw"
                />
              </div>
              <figcaption className="mt-3 font-(family-name:--font-display) text-sm leading-[1.4] font-medium text-subtle">Clear systems built to scale.</figcaption>
            </figure>

            <div className="col-span-full grid gap-6 min-[60.001rem]:col-span-6 min-[60.001rem]:col-start-7 min-[60.001rem]:pt-4 [&_p:not([class])]:max-w-[60ch] [&_p:not([class])]:text-subtle">
              <h2 id="about-title" data-reveal>
                Backends that are easy to trust.
              </h2>
              <p data-reveal className="max-w-[54ch] text-(length:--text-lead) leading-[1.55] text-subtle">
                I&apos;m a backend engineer at DataInsight, working mainly with Node.js, TypeScript, PostgreSQL, and
                Redis. I turn loose product requirements into APIs and services that are clear to read, safe to change,
                and simple to run.
              </p>
              <p data-reveal>
                Good backend work is mostly invisible: requests stay fast, failures are easy to trace, and the next
                engineer can follow the code without a walkthrough. That&apos;s the standard I hold my work to, from the
                first schema to the last deploy.
              </p>

              <ul className="mt-10 list-none border-t border-border [&_li]:grid [&_li]:grid-cols-[24px_minmax(0,1fr)] [&_li]:gap-x-4 [&_li]:border-b [&_li]:border-border [&_li]:py-6 [&_svg]:mt-0.5 [&_svg]:size-5 [&_svg]:text-system [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:tracking-[-.01em] [&_p]:mt-1 [&_p]:max-w-[58ch] [&_p]:text-subtle">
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
            </div>
          </div>

          <dl className="mt-24 grid grid-cols-1 border-t border-foreground min-[40.001rem]:grid-cols-3 [&>div]:flex [&>div]:flex-col-reverse [&>div]:justify-end [&>div]:gap-2 [&>div]:border-t [&>div]:border-border [&>div]:py-4 [&>div:first-child]:border-t-0 min-[40.001rem]:[&>div]:border-t-0 min-[40.001rem]:[&>div]:border-l min-[40.001rem]:[&>div]:px-6 min-[40.001rem]:[&>div]:pt-6 min-[40.001rem]:[&>div]:pb-0 min-[40.001rem]:[&>div:first-child]:border-l-0 min-[40.001rem]:[&>div:first-child]:pl-0 [&_dd]:m-0 [&_dd]:font-(family-name:--font-display) [&_dd]:text-(length:--text-display-s) [&_dd]:leading-none [&_dd]:font-semibold [&_dd]:tracking-[-.03em] [&_dd]:tabular-nums [&_dt]:text-sm [&_dt]:text-muted-foreground" data-reveal>
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </SectionReveal>
  );
}
