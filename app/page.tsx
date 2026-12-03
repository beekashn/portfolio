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

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      {/* Keyboard users: first Tab reveals this link to jump past the header */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:text-sm focus:font-display focus:font-semibold focus:text-primary-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <SmoothScroll />
      <ScrollProgress />
      <BackToTopButton />

      {/* Ambient background blobs: radial gradients instead of filter: blur(),
          so the GPU just moves a texture instead of re-blurring every frame. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="animate-float-a absolute -left-72 -top-52 h-[47rem] w-[47rem] rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--primary)_14%,transparent)_0%,transparent_65%)]" />
        <div className="animate-float-b absolute -right-60 top-32 h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--secondary)_14%,transparent)_0%,transparent_65%)]" />
        <div className="animate-float-c absolute bottom-16 left-1/4 h-[33rem] w-[33rem] rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--chart-3)_11%,transparent)_0%,transparent_65%)]" />
      </div>

      <SiteHeader />

      <main id="main" tabIndex={-1} className="outline-none mx-auto flex w-full max-w-360 flex-col gap-8 px-4 pt-28 sm:px-6 lg:gap-10 lg:px-8">
        <HeroSection />
        <AboutSection />
        <SkillsSection />
        <ProjectsSection />
        <ExperienceSection />
        <ContactSection />
      </main>

      <SiteFooter />
    </div>
  );
}
