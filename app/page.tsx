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
      <a href="#main" className="inline-flex min-h-12 cursor-pointer touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-md border px-6 font-(family-name:--font-display) text-base leading-none font-medium tracking-[-.005em] no-underline shadow-sm transition-transform hover:-translate-y-px active:translate-y-0.5 motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-55 aria-busy:cursor-progress [&_svg]:size-4 [&_svg]:shrink-0 bg-primary text-primary-foreground border-primary fixed top-4 left-4 z-(--z-toast) -translate-y-[200%] focus:translate-y-0">
        Skip to content
      </a>
      <SmoothScroll />
      <ScrollProgress />
      <BackToTopButton />

      <SiteHeader />

      <main id="main" tabIndex={-1} style={{ outline: "none" }}>
        <HeroSection />
        <AboutSection />
        {/* <SystemSection /> */}
        <SkillsSection />
        <ProjectsSection />
        <ExperienceSection />
        <ContactSection />
      </main>

      <SiteFooter />
    </>
  );
}
