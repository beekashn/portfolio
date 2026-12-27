import { cookies } from "next/headers";
import { loadHuntProgress } from "@/lib/hunt-progress";
import { HuntProvider } from "@/components/hunt-trace";
import { PortfolioViews } from "@/components/portfolio-views";
import { ContactGuideProvider } from "@/components/contact-guide";
import { MorseGuideProvider } from "@/components/morse-guide";
import { AboutSection } from "@/sections/about-section";
import { ContactSection } from "@/sections/contact-section";
import { ExperienceSection } from "@/sections/experience-section";
import { HeroSection } from "@/sections/hero-section";
import { ProjectsSection } from "@/sections/projects-section";
import { SkillsSection } from "@/sections/skills-section";

export default async function Home({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  // Resolve the skin before Ping enters, without a Supabase request for guests.
  const hasSession = (await cookies()).getAll().some(({ name }) => /^sb-.+-auth-token(?:\.\d+)?$/.test(name));
  const player = hasSession ? await loadHuntProgress(false, true).catch(() => null) : null;
  return (
    <ContactGuideProvider>
      <a href="#main" className="inline-flex min-h-12 cursor-pointer touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-md border px-6 font-(family-name:--font-display) text-base leading-none font-medium tracking-[-.005em] no-underline shadow-sm transition-transform hover:-translate-y-px active:translate-y-0.5 motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0 motion-reduce:transition-none focus-visible:outline-offset-3 disabled:cursor-not-allowed disabled:opacity-55 aria-busy:cursor-progress [&_svg]:size-4 [&_svg]:shrink-0 bg-primary text-primary-foreground border-primary fixed top-4 left-4 z-(--z-toast) -translate-y-[200%] focus:translate-y-0">
        Skip to content
      </a>
      <HuntProvider initial={player instanceof Response ? null : player}>
        <MorseGuideProvider>
          <PortfolioViews initialFocusMode={mode === "focus"}>
            <HeroSection />
            <AboutSection />
            <SkillsSection />
            <ProjectsSection />
            <ExperienceSection />
            <ContactSection />
          </PortfolioViews>
        </MorseGuideProvider>
      </HuntProvider>
    </ContactGuideProvider>
  );
}
