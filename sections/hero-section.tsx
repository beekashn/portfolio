"use client";

import Image from "next/image";
import { useRef } from "react";
import { hasProjects } from "@/lib/projects";
import { ArrowDownRight, Download, MapPin } from "lucide-react";
import { FULL_MOTION, gsap, useGSAP } from "@/lib/gsap";
import { scrollToSection } from "@/lib/scroll-to-section";
import "./hero-section.css";

const bikashMorse = ["-...", "..", "-.-", ".-", "...", "...."];

export function HeroSection() {
  const hero = useRef<HTMLElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add(FULL_MOTION, () => {
      gsap.to(".hero-range", {
        "--parallax": 1,
        ease: "none",
        scrollTrigger: {
          trigger: hero.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    });
    return () => media.revert();
  }, { scope: hero });

  return (
    <section
      ref={hero}
      id="home"
      aria-labelledby="hero-title"
      className="hero relative isolate overflow-clip"
      onPointerMove={({ currentTarget, clientX, clientY, pointerType }) => {
        if (pointerType !== "mouse") return;
        currentTarget.style.setProperty("--sun-x", `${(clientX / window.innerWidth - 0.5) * 22}px`);
        currentTarget.style.setProperty("--sun-y", `${(clientY / window.innerHeight - 0.5) * 14}px`);
      }}
      onPointerLeave={({ currentTarget }) => {
        currentTarget.style.removeProperty("--sun-x");
        currentTarget.style.removeProperty("--sun-y");
      }}
    >
      <div className="hero-sky pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="hero-range">
          <Image src="/pokhara-range.webp" alt="" fill preload />
        </div>
      </div>

      <div className="hero-frame mx-auto flex min-h-(--section-height) max-w-(--container) flex-col px-(--gutter) pt-(--header-h)">
        <div className="hero-intro">
          <h1 id="hero-title">
            Backend
            <span className="hero-portrait" aria-hidden="true">
              <span className="hero-portrait-window">
                <Image src="/bikash-hero.png" alt="" width={432} height={432} preload unoptimized />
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
              <span className="hero-word">Engineer</span>
            </span>
          </h1>

          <div className="hero-bio">
            <p className="text-balance">
              I&rsquo;m <strong>Bikash Basaula</strong>. I build reliable backend systems that are easy to maintain.
            </p>
            <div className="hero-actions">
              {hasProjects && (
                <button type="button" onClick={() => scrollToSection("projects")}>
                  <ArrowDownRight aria-hidden="true" />
                  View projects
                </button>
              )}
              <a href="/resume-Bikash-Basaula.pdf" download="Bikash_Basaula_Resume.pdf">
                <Download size={17} aria-hidden="true" />
                Download CV
              </a>
            </div>
          </div>
        </div>

        <div className="flex min-h-18 flex-wrap items-center justify-between gap-1 text-sm text-subtle md:min-h-24 md:text-[.95rem]">
          <div className="flex gap-4 md:gap-8 [&_a]:py-3 [&_a:hover]:underline [&_a:hover]:decoration-signal">
            <a href="https://github.com/beekashn" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://linkedin.com/in/bikash-basaula-283854210" target="_blank" rel="noreferrer">LinkedIn</a>
          </div>
          <span className="inline-flex items-center gap-2">
            <MapPin size={17} className="text-signal" aria-hidden="true" />
            Pokhara, Nepal
          </span>
        </div>
      </div>
    </section>
  );
}
