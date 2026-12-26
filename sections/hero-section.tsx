"use client";

import Image from "next/image";
import { MorseTrigger } from "@/components/morse-guide";
import { SkyToggle, SkyClock, skyStyle } from "./hero-sky";
import { usePokharaSky } from "@/components/theme-provider";
import { hasProjects } from "@/lib/projects";
import { cvLink, profile } from "@/lib/site-data";
import { ArrowDownRight, Download } from "lucide-react";
import { scrollToSection } from "@/lib/scroll-to-section";
import "./hero-section.css";

export function HeroSection() {
  const { sky, preview } = usePokharaSky();

  return (
    <section id="home" style={skyStyle(sky)} data-preview={preview !== null || undefined} aria-labelledby="hero-title" className="hero relative isolate overflow-clip">
      <div className="hero-sky pointer-events-none absolute inset-0 -z-10">
        <div className="hero-range">
          <SkyToggle />
          <SkyToggle companion />
          <Image
            src="/images/scenery/pokhara-range.webp" alt="" fill preload
            sizes="(max-width: 48rem) max(100vw, 38.64rem, 80.78svh), (max-aspect-ratio: 6/5) max(100vw, 105.37svh), max(100vw, 175.61svh)"
          />
        </div>
      </div>

      <div className="hero-frame mx-auto flex min-h-(--section-height) max-w-(--container) flex-col px-(--gutter) pt-(--header-h)">
        <div className="hero-intro">
          <h1 id="hero-title" aria-label="Backend Engineer">
            Backend
            <span className="hero-portrait" aria-hidden="true">
              <span className="hero-portrait-window">
                <Image
                  src="/images/portraits/bikash-hero.webp" alt="" width={480} height={480} preload
                  sizes="(max-width: 48rem) 16vw, (max-aspect-ratio: 6/5) min(16vw, 8rem), min(9.2vw, 16.4svh, 9.75rem)"
                />
              </span>
            </span>{" "}
            <span className="hero-specialty">
              <MorseTrigger />
              <span>Engineer</span>
            </span>
          </h1>

          <div className="hero-bio">
            <p className="text-balance">
              I&rsquo;m <strong>{profile.name}</strong>. {profile.bio}
            </p>
            <div className="hero-actions">
              {hasProjects && (
                <button type="button" onClick={() => scrollToSection("projects")}
                  className="cursor-pointer touch-manipulation rounded-full focus-visible:outline-offset-3">
                  <span>
                    <ArrowDownRight aria-hidden="true" />
                    View projects
                  </span>
                </button>
              )}
              <a {...cvLink}>
                <Download size={17} aria-hidden="true" />
                Download CV
              </a>
            </div>
          </div>
        </div>

        <div className="flex min-h-18 flex-wrap items-center justify-between gap-1 text-sm text-subtle max-[26rem]:text-[clamp(.75rem,3.5vw,.875rem)] md:min-h-24 md:text-[.95rem]">
          <div className="flex gap-4 max-[26rem]:gap-2 md:gap-8 [&_a]:py-3 [&_a:hover]:underline [&_a:hover]:decoration-signal">
            <a href="https://github.com/beekashn" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://linkedin.com/in/bikash-basaula-283854210" target="_blank" rel="noreferrer">LinkedIn</a>
          </div>
          <div className="ml-auto flex items-center gap-3 max-[26rem]:gap-1.5 max-[26rem]:[&_svg]:size-3.5">
            <SkyClock />
          </div>
        </div>
      </div>
    </section>
  );
}
