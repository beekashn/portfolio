import Image from "next/image";
import CountUp from "@/components/CountUp";
import { SectionReveal } from "@/components/section-reveal";
import { profile, sectionNumber, stats } from "@/lib/site-data";
import "./about-section.css";

export function AboutSection() {
  return (
    <SectionReveal className="about-section bg-secondary">
      <section id="about" aria-labelledby="about-title" className="grid">
        <div className="about-layout mx-auto w-full max-w-(--container) px-(--gutter)">
          <p className="about-eyebrow" data-reveal>
            <span><span className="text-signal">{sectionNumber("about")}</span> / About</span>
            <span>{profile.location} · 28.2°N 83.9°E</span>
          </p>

          <h2 id="about-title" data-reveal>
            About me<span className="text-signal">.</span>
          </h2>

          <div className="about-story" data-reveal>
            <p>Behind the scenes.</p>
            <p>
              I&rsquo;m fascinated by everything that happens between a request and a response.
              From database design to distributed systems, I enjoy exploring the engineering that
              makes software feel effortless.
            </p>
          </div>

          <picture className="about-portrait">
            <source media="(max-width: 48rem)" srcSet="/images/portraits/bikash-about-small.webp" />
            <Image
              src="/images/portraits/bikash-about.webp" alt="Bikash Basaula" width={1152} height={1152}
              sizes="(max-aspect-ratio: 4/5) 62svh, min(60vw, 49rem, 90svh)"
              loading="lazy" fetchPriority="low"
            />
          </picture>

          <dl className="about-stats">
            {stats.map((stat, i) => (
              <div key={stat.label}>
                <dt><span aria-hidden="true">0{i + 1}</span>{stat.label}</dt>
                <dd>
                  <CountUp
                    to={stat.value}
                    duration={1}
                    separator=","
                    suffix="+"
                    replayOnHover
                    className="count-up-text"
                  />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </SectionReveal>
  );
}
