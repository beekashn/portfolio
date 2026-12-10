"use client";

import { Download, Mail, MapPin } from "lucide-react";

import { brandIcons } from "@/components/brand-icons";
import { SignalField } from "@/components/signal-field";
import { HeroDial } from "@/components/hero-dial";
import { scrollToSection } from "@/lib/scroll-to-section";

const GitHubIcon = brandIcons.github;
const LinkedInIcon = brandIcons.linkedin;

export function HeroSection() {
  return (
    <section id="home" className="relative isolate flex h-auto min-h-0 scroll-mt-0 items-center overflow-visible pt-(--header-h) min-[60.001rem]:h-svh min-[60.001rem]:min-h-150 min-[60.001rem]:overflow-clip">
      <SignalField className="pointer-events-none absolute inset-0 -z-10 hidden size-full opacity-45 contain-strict min-[60.001rem]:block" />

      <div className="mx-auto w-full max-w-(--container) px-(--gutter) grid grid-cols-1 items-center gap-1 pt-10 pb-10 sm:gap-10 sm:pt-16 min-[60.001rem]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[60.001rem]:gap-16 min-[60.001rem]:py-(--hero-pad) min-[72.001rem]:gap-24">
        <div>
          <h1 className="max-w-none">
            <span className="block text-(length:--text-hero) leading-[.98] tracking-[-.035em]">Er. Bikash Basaula</span>
            <span className="mt-4 block text-(length:--text-title) leading-[1.2] font-medium tracking-[-.015em]">Backend Software Engineer</span>
          </h1>

          <p className="max-w-[42ch] text-(length:--text-lead) leading-[1.55] text-subtle mt-6">
            I build secure, maintainable backend systems with an emphasis on clarity, thoughtful
            architecture, and smooth delivery.
          </p>

          <div className="mt-[clamp(var(--space-lg),4svh,var(--space-xl))] flex flex-wrap items-center gap-x-4 gap-y-3">
            <button type="button" onClick={() => scrollToSection("projects")} className="max-[40rem]:flex-auto inline-flex min-h-12 cursor-pointer touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-md border px-6 font-(family-name:--font-display) text-base leading-none font-medium tracking-[-.005em] no-underline shadow-sm transition-transform hover:-translate-y-px active:translate-y-0.5 motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-55 aria-busy:cursor-progress [&_svg]:size-4 [&_svg]:shrink-0 bg-primary text-primary-foreground border-primary">
              View projects
            </button>
            <a href="/resume-Bikash-Basaula.pdf" download="Bikash_Basaula_Resume.pdf" className="max-[40rem]:flex-auto inline-flex min-h-12 cursor-pointer touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-md border border-border-strong bg-background px-6 font-(family-name:--font-display) text-base leading-none font-medium tracking-[-.005em] text-foreground no-underline shadow-sm transition-transform hover:-translate-y-px active:translate-y-0.5 motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-55 aria-busy:cursor-progress [&_svg]:size-4 [&_svg]:shrink-0">
              <Download aria-hidden="true" />
              Download CV
            </a>
          </div>

          <ul className="mt-[clamp(var(--space-md),4svh,var(--space-xl))] hidden list-none flex-wrap items-center gap-x-6 sm:flex gap-y-1 border-t border-border pt-4 text-sm text-muted-foreground [&_li]:inline-flex [&_li]:min-h-8 [&_li]:items-center [&_li]:gap-1.5 [&_svg]:size-3.5 [&_svg]:shrink-0 [&_a]:inline-flex [&_a]:min-h-8 [&_a]:items-center [&_a]:gap-1.5 [&_a]:text-subtle [&_a]:no-underline [&_a:hover]:text-foreground [&_a:hover]:underline [&_a:hover]:decoration-signal [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-ring">
            <li>
              <MapPin aria-hidden="true" />
              Pokhara, Nepal
            </li>
            <li>
              <a href="https://github.com/beekashn" target="_blank" rel="noreferrer">
                <GitHubIcon />
                GitHub
              </a>
            </li>
            <li>
              <a href="https://linkedin.com/in/bikash-basaula-283854210" target="_blank" rel="noreferrer">
                <LinkedInIcon />
                LinkedIn
              </a>
            </li>
            <li>
              <button type="button" onClick={() => scrollToSection("contact")} className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-subtle transition-colors hover:text-foreground hover:underline hover:decoration-signal underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
                <Mail aria-hidden="true" />
                Get in touch
              </button>
            </li>
          </ul>
        </div>

        <HeroDial />
      </div>
    </section>
  );
}
