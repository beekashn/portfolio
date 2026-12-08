import { ScrollProgress } from "@/components/scroll-progress";
import { SmoothScroll } from "@/components/smooth-scroll";
import { BackToTopButton } from "@/components/back-to-top-button";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AboutSection } from "@/sections/about-section";
import { ContactSection } from "@/sections/contact-section";
import { ExperienceSection } from "@/sections/experience-section";
import { HeroSection } from "@/sections/hero-section";
import { ProjectsSection } from "@/sections/projects-section";
import { SkillsSection } from "@/sections/skills-section";
import { SystemSection } from "@/sections/system-section";

export default function Home() {
  return (
    <>
      {/* Keyboard users: first Tab reveals this link to jump past the header */}
      <a href="#main" className="key key--primary skip-link">
        Skip to content
      </a>
      <SmoothScroll />
      <ScrollProgress />
      <BackToTopButton />

      <SiteHeader />

      <main id="main" tabIndex={-1} style={{ outline: "none" }}>
        <HeroSection />
        <SystemSection />
        <AboutSection />
        <SkillsSection />
        <ProjectsSection />
        <ExperienceSection />
        <ContactSection />
      </main>

      <SiteFooter />
    </>
  );
}
