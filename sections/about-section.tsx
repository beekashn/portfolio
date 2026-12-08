import Image from "next/image";
import { SectionReveal } from "@/components/section-reveal";
import { serviceCards, stats } from "@/lib/site-data";

export function AboutSection() {
  return (
    <SectionReveal>
      <section id="about" className="section" aria-labelledby="about-title">
        <div className="container">
          <div className="about__grid">
            <figure data-reveal className="about__portrait">
              <div className="about__photo">
                <Image
                  src="/photo-1.webp"
                  alt="Portrait of Er. Bikash Basaula"
                  fill
                  sizes="(min-width: 60rem) 40vw, (min-width: 40rem) 50vw, 100vw"
                />
              </div>
              <figcaption className="about__caption">Clear systems built to scale.</figcaption>
            </figure>

            <div className="about__body">
              <h2 id="about-title" data-reveal>
                Backends that are easy to trust.
              </h2>
              <p data-reveal className="lead">
                I&apos;m a backend engineer at DataInsight, working mainly with Node.js, TypeScript, PostgreSQL, and
                Redis. I turn loose product requirements into APIs and services that are clear to read, safe to change,
                and simple to run.
              </p>
              <p data-reveal>
                Good backend work is mostly invisible: requests stay fast, failures are easy to trace, and the next
                engineer can follow the code without a walkthrough. That&apos;s the standard I hold my work to, from the
                first schema to the last deploy.
              </p>

              <ul className="principles">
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

          <dl className="figures" data-reveal>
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
