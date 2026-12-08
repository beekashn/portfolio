"use client";

import { Download, MapPin } from "lucide-react";

import { brandIcons } from "@/components/brand-icons";
import { SignalField } from "@/components/signal-field";
import { HeroDial } from "@/components/hero-dial";
import { scrollToSection } from "@/lib/scroll-to-section";

const GitHubIcon = brandIcons.github;
const LinkedInIcon = brandIcons.linkedin;

export function HeroSection() {
  return (
    <section id="home" className="hero">
      <SignalField className="hero__field" />

      <div className="container hero__inner">
        <div>
          <h1 className="hero__title">
            <span className="hero__name">Er. Bikash Basaula</span>
            <span className="hero__role">Backend Software Engineer</span>
          </h1>

          <p className="lead hero__lede">
            I build secure, maintainable backend systems with an emphasis on clarity, thoughtful
            architecture, and smooth delivery.
          </p>

          <div className="hero__actions">
            <button type="button" onClick={() => scrollToSection("projects")} className="key key--primary">
              View projects
            </button>
            <a href="/resume-Bikash-Basaula.pdf" download="Bikash_Basaula_Resume.pdf" className="key">
              <Download aria-hidden="true" />
              Download CV
            </a>
            <button type="button" onClick={() => scrollToSection("contact")} className="tlink">
              Get in touch
            </button>
          </div>

          <ul className="hero__meta">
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
          </ul>
        </div>

        <HeroDial />
      </div>
    </section>
  );
}
