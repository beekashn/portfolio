"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { navItems } from "@/lib/site-data";
import { scrollToSection, scrollToTop } from "@/lib/scroll-to-section";
import { Menu, X } from "lucide-react";

export function SiteHeader() {
  const [activeSection, setActiveSection] = useState("home");
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setMobileOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 768px)");
    const onBreakpoint = () => {
      if (desktop.matches) setMobileOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    desktop.addEventListener("change", onBreakpoint);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      desktop.removeEventListener("change", onBreakpoint);
    };
  }, [mobileOpen]);

  const handleHomeClick = () => {
    setActiveSection("home");
    setMobileOpen(false);
    scrollToTop();
  };

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 16);
    };
    const handleScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const sections = ["home", ...navItems.map((item) => item.id)]
      .map((id) => document.getElementById(id))
      .filter((node): node is HTMLElement => Boolean(node));

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        }
      },
      { rootMargin: "-35% 0px -64% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const activeLabel = navItems.find((item) => item.id === activeSection)?.label;

  return (
    <header data-site-header ref={headerRef} className="fixed inset-x-0 top-0 z-(--z-sticky-nav) border-b border-transparent bg-background transition-colors data-[scrolled=true]:border-border" data-scrolled={scrolled || mobileOpen}>
      <div className="mx-auto w-full max-w-(--container) px-(--gutter) flex h-(--header-h) items-center gap-4">
        <button
          type="button"
          onClick={handleHomeClick}
          aria-label="Bikash Basaula, back to top"
          className="inline-flex min-h-11 cursor-pointer items-center gap-3 border-0 bg-transparent p-0 font-(family-name:--font-display) text-lg leading-none font-semibold tracking-[-.02em] whitespace-nowrap text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [&_img]:size-7 [&_img]:shrink-0 [&_img]:rounded-md"
        >
          <Image src="/bikash-avatar.webp" alt="" width={28} height={28} priority />
          <span className="hidden sm:inline">Bikash Basaula</span>
        </button>

        {activeLabel && (
          <span className="hidden whitespace-nowrap font-(family-name:--font-display) text-lg leading-none font-medium text-muted-foreground min-[72rem]:inline" aria-hidden="true">
            / {activeLabel}
          </span>
        )}

        <nav aria-label="Primary" className="ml-auto hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "true" : undefined}
                onClick={() => {
                  setActiveSection(item.id);
                  scrollToSection(item.id);
                }}
                className="relative min-h-11 cursor-pointer border-0 bg-transparent px-3 font-(family-name:--font-display) text-[.9375rem] leading-none font-medium whitespace-nowrap text-subtle transition-colors hover:text-foreground active:text-subtle aria-current:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring after:absolute after:right-3 after:bottom-2 after:left-3 after:h-0.5 after:origin-left after:scale-x-0 after:bg-signal after:transition-transform after:content-[''] aria-current:after:scale-x-100"
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-2">
          <button
            type="button"
            onClick={() => scrollToSection("contact")}
            className="cursor-pointer touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-md border font-(family-name:--font-display) leading-none font-medium tracking-[-.005em] no-underline shadow-sm transition-transform hover:-translate-y-px active:translate-y-0.5 motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-55 aria-busy:cursor-progress [&_svg]:size-4 [&_svg]:shrink-0 bg-primary text-primary-foreground border-primary min-h-11 px-4 text-sm hidden sm:inline-flex md:hidden lg:inline-flex"
          >
            Let&apos;s talk
          </button>
          <ThemeToggle />
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex cursor-pointer touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-md border border-border-strong bg-background font-(family-name:--font-display) text-base leading-none font-medium tracking-[-.005em] text-foreground no-underline shadow-sm transition-transform hover:-translate-y-px active:translate-y-0.5 motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-55 aria-busy:cursor-progress [&_svg]:size-4 [&_svg]:shrink-0 w-11 min-h-11 px-0 relative md:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            <Menu className="absolute transition-all in-aria-expanded:scale-80 in-aria-expanded:-rotate-45 in-aria-expanded:opacity-0" width={18} height={18} aria-hidden="true" />
            <X className="absolute transition-all in-aria-[expanded=false]:scale-80 in-aria-[expanded=false]:-rotate-45 in-aria-[expanded=false]:opacity-0" width={18} height={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div id="mobile-menu" inert={!mobileOpen} data-open={mobileOpen} className="pointer-events-none absolute inset-x-0 top-full -translate-y-2 border-b border-border bg-background opacity-0 shadow-sm transition-all data-[open=true]:pointer-events-auto data-[open=true]:translate-y-0 data-[open=true]:opacity-100 md:hidden [&_nav]:grid [&_nav]:pt-2 [&_nav]:pb-4">
        <nav aria-label="Mobile" className="mx-auto w-full max-w-(--container) px-(--gutter)">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "true" : undefined}
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileOpen(false);
                  scrollToSection(item.id);
                }}
                className="flex min-h-14 cursor-pointer items-center border-0 border-t border-border bg-transparent p-0 text-left font-(family-name:--font-display) text-xl leading-none font-medium tracking-[-.02em] text-subtle transition-colors first:border-t-0 hover:text-foreground active:text-muted-foreground aria-current:text-signal-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
