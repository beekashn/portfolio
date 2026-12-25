"use client";

import Image from "next/image";
import { usePokharaWeather } from "@/components/ping-environment";
import { hasProjects } from "@/lib/projects";
import { cvLink, profile } from "@/lib/site-data";
import { ArrowDownRight, Download, MapPin } from "lucide-react";
import { scrollToSection } from "@/lib/scroll-to-section";
import "./hero-section.css";

const bikashMorse = ["-...", "..", "-.-", ".-", "...", "...."];

export function HeroSection() {
  const weather = usePokharaWeather();

  return (
    <section id="home" aria-labelledby="hero-title" className="hero relative isolate overflow-clip">
      <div className="hero-sky pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="hero-range">
          <span className="hero-sun" />
          <Image
            src="/images/scenery/pokhara-range.webp" alt="" fill preload
            sizes="(max-width: 48rem) max(100vw, 38.64rem, 80.78svh), (max-aspect-ratio: 6/5) max(100vw, 105.37svh), max(100vw, 175.61svh)"
          />
        </div>
      </div>

      <div className="hero-frame mx-auto flex min-h-(--section-height) max-w-(--container) flex-col px-(--gutter) pt-(--header-h)">
        <div className="hero-intro">
          <h1 id="hero-title">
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
              <span className="hero-morse" aria-hidden="true">
                {bikashMorse.map((letter, index) => (
                  <span key={letter}>
                    {Array.from(letter, (mark, i) => (
                      <span
                        key={i}
                        className={mark === "-" ? "morse-mark dash" : "morse-mark"}
                        style={{ animationDelay: `${420 + index * 180 + i * 38}ms` }}
                      />
                    ))}
                  </span>
                ))}
              </span>
              <span>Engineer</span>
            </span>
          </h1>

          <div className="hero-bio">
            <p className="text-balance">
              I&rsquo;m <strong>{profile.name}</strong>. {profile.bio}
            </p>
            <div className="hero-actions">
              {hasProjects && (
                <button type="button" onClick={() => scrollToSection("projects")}>
                  <ArrowDownRight aria-hidden="true" />
                  View projects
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
            <span className="inline-flex items-center gap-2 whitespace-nowrap max-[26rem]:gap-1">
              <MapPin size={17} className="text-signal" aria-hidden="true" />
              {profile.location}
            </span>
            {weather && (
              <a href="https://open-meteo.com/" target="_blank" rel="noreferrer"
                title={`${weather.condition} in Pokhara · Open-Meteo`}
                aria-label={`Pokhara weather, ${weather.temperature}°C, ${weather.condition}. Data from Open-Meteo`}
                className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap tabular-nums hover:text-foreground max-[26rem]:gap-1">
                <span aria-hidden="true" className="mr-1.5 h-3.5 w-px bg-border-strong max-[26rem]:mr-0.5" />
                <weather.Icon size={17} className="text-signal" aria-hidden="true" />
                {weather.temperature}°C
                <span className="hidden sm:inline">{weather.condition}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
