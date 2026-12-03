"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useRef } from "react";
import type { CSSProperties } from "react";
import { brandIcons } from "@/components/brand-icons";
import { projects } from "@/lib/site-data";
import { gsap, ScrollTrigger, useGSAP, EASE_OUT, FULL_MOTION, REDUCED_MOTION } from "@/lib/gsap";

const projectModes = [
  { label: "API Platform", icon: brandIcons.postgresql, accent: "var(--primary)" },
  { label: "CI/CD Pipeline", icon: brandIcons.aws, accent: "var(--secondary)" },
  { label: "Payments System", icon: brandIcons.stripe, accent: "var(--chart-3)" },
];

export function ProjectsSection() {
  const ref = useRef<HTMLElement | null>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const targets = [
        ...gsap.utils.toArray<HTMLElement>("[data-reveal]", root),
        ...gsap.utils.toArray<HTMLElement>("[data-project-module]", root),
      ];
      const mm = gsap.matchMedia();

      mm.add(FULL_MOTION, () => {
        ScrollTrigger.batch(targets, {
          start: "top 88%",
          once: true,
          onEnter: (batch) =>
            gsap.fromTo(
              batch,
              { autoAlpha: 0, y: 32 },
              { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.12, ease: EASE_OUT, overwrite: true, clearProps: "transform" },
            ),
        });
      });

      mm.add(REDUCED_MOTION, () => {
        gsap.set(targets, { autoAlpha: 1 });
      });
    },
    { scope: ref },
  );

  return (
    <section id="projects" ref={ref} className="relative scroll-mt-20 py-8 sm:py-12">
      {/* Heading */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div data-reveal>
          <div className="inline-flex items-center gap-3">
            <span className="h-px w-10 bg-primary/55" />
            <p className="section-label text-[11px] tracking-[0.32em] text-foreground/70">Projects</p>
          </div>
          <h2 className="mt-5 text-3xl font-display font-bold leading-[1.02] tracking-tight sm:text-4xl lg:text-5xl">
            Selected projects.
          </h2>
          <p className="mt-5 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base font-serif">
            A compact look at three projects that reflect how I approach system design, delivery, and dependable software.
          </p>
        </div>
        <Link
          href="https://github.com/beekashn"
          target="_blank"
          rel="noreferrer"
          data-reveal
          className="group inline-flex items-center gap-2 self-start rounded-full bg-background/55 px-5 py-2.5 text-sm font-display font-medium ring-1 ring-border/55 transition-[translate,color,box-shadow] duration-300 hover:-translate-y-0.5 hover:text-primary hover:ring-primary/25 lg:self-end"
        >
          All on GitHub
          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>

      {/* Project cards: one per row, all content visible */}
      <div className="mt-12 flex flex-col gap-6">
        {projects.map((project, index) => {
          const mode = projectModes[index];
          const Icon = mode.icon;

          return (
            <article
              key={project.title}
              data-project-module
              style={{ "--project-accent": mode.accent } as CSSProperties}
              className="group relative overflow-hidden rounded-4xl border border-border/50 bg-card/70 transition-[border-color,box-shadow] duration-500 hover:border-[color-mix(in_oklab,var(--project-accent)_40%,transparent)] hover:shadow-[0_30px_70px_-45px_color-mix(in_oklab,var(--project-accent)_55%,transparent)]"
            >
              {/* Accent line on top */}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--project-accent),transparent)] opacity-60"
              />

              <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
                {/* Left: what it is */}
                <div className="flex flex-col p-6 sm:p-8 lg:p-10">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[color-mix(in_oklab,var(--project-accent)_14%,transparent)] text-(--project-accent) ring-1 ring-[color-mix(in_oklab,var(--project-accent)_25%,transparent)]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono-custom text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
                        {mode.label}
                      </span>
                    </div>
                    <span className="font-display text-4xl font-bold leading-none text-border sm:text-5xl">
                      0{index + 1}
                    </span>
                  </div>

                  <h3 className="mt-7 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                    {project.title}
                  </h3>
                  <p className="mt-3 max-w-md text-sm leading-7 text-muted-foreground font-serif sm:text-base">
                    {project.description}
                  </p>

                  <div className="mt-6 flex flex-wrap gap-2">
                    {project.stack.split(", ").map((tech) => (
                      <span key={tech} className="tech-tag">
                        {tech}
                      </span>
                    ))}
                  </div>

                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="group/link mt-8 inline-flex items-center gap-2 self-start text-sm font-display font-semibold text-(--project-accent)"
                    >
                      View on GitHub
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5" />
                    </a>
                  )}
                </div>

                {/* Right: what I built */}
                <div className="border-t border-border/50 bg-background/40 p-6 sm:p-8 lg:border-l lg:border-t-0 lg:p-10">
                  <p className="font-mono-custom text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
                    What I built
                  </p>
                  <ul className="mt-5 divide-y divide-border/40">
                    {project.highlights.map((highlight, i) => (
                      <li key={highlight} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                        <span className="pt-0.5 font-mono-custom text-xs text-(--project-accent)">
                          0{i + 1}
                        </span>
                        <p className="text-sm leading-7 text-foreground/80 font-serif sm:text-[15px]">
                          {highlight}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
