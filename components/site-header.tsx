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

  // Mobile menu: close on Escape, on a tap outside the header, or when the
  // viewport grows past the mobile breakpoint.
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

  // Header background: only re-render when the threshold is crossed.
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

  // Active nav item: let the browser report which section crosses a line ~35%
  // down the viewport instead of measuring every section on every scroll.
  useEffect(() => {
    // "home" isn't a nav link, but tracking it clears the highlight at the top.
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

  return (
    <header ref={headerRef} className="fixed inset-x-0 top-4 z-50 px-4 sm:px-6 lg:px-8">
      <div
        className={`mx-auto flex max-w-6xl items-center justify-between rounded-full px-4 py-3 backdrop-blur-2xl transition-[background-color,box-shadow] duration-500 ${
          scrolled
            ? "bg-background/82 shadow-[0_18px_40px_-24px_hsl(0_0%_0%/0.28)] ring-1 ring-border/45"
            : "bg-background/50 ring-1 ring-border/25"
        }`}
      >
        {/* Logo */}
        <button
          type="button"
          onClick={handleHomeClick}
          aria-label="Bikash Basaula — back to top"
          className="flex cursor-pointer items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Image
            src="/favicon.ico"
            alt=""
            width={32}
            height={32}
            priority
            className="h-8 w-8 rounded-full"
          />
          <span className="hidden text-sm font-bold tracking-[0.18em] font-display sm:block">
            BIKASH
          </span>
        </button>

        {/* Desktop nav */}
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => { setActiveSection(item.id); scrollToSection(item.id); }}
                className={`relative cursor-pointer rounded-full px-3.5 py-2 text-sm font-display font-medium transition-[background-color,color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? "bg-primary/10 text-primary ring-1 ring-primary/18"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/35"
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute bottom-1 left-1/2 h-0.5 w-3 -translate-x-1/2 rounded-full bg-primary" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollToSection("contact")}
            className="hidden cursor-pointer rounded-full bg-primary px-4 py-2 text-sm font-display font-semibold text-primary-foreground transition-[translate,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/25 sm:inline-flex"
          >
            Let&apos;s talk
          </button>
          <ThemeToggle />
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-card/70 text-foreground ring-1 ring-border/60 md:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            {/* Icons cross-fade and rotate instead of popping */}
            <Menu
              className={`absolute h-4 w-4 transition-[opacity,rotate,scale] duration-300 ${
                mobileOpen ? "rotate-90 scale-75 opacity-0" : "rotate-0 scale-100 opacity-100"
              }`}
            />
            <X
              className={`absolute h-4 w-4 transition-[opacity,rotate,scale] duration-300 ${
                mobileOpen ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-75 opacity-0"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Mobile menu: always rendered so it can animate; inert while closed */}
      <div
        id="mobile-menu"
        inert={!mobileOpen}
        className={`mx-auto mt-2 max-w-6xl origin-top transition-[opacity,translate,scale] duration-300 ease-out md:hidden ${
          mobileOpen
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none -translate-y-2 scale-[0.98] opacity-0"
        }`}
      >
        <div className="rounded-[1.75rem] bg-background/95 p-4 shadow-xl ring-1 ring-border/60 backdrop-blur-2xl">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {navItems.map((item, index) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  style={{ transitionDelay: mobileOpen ? `${60 + index * 35}ms` : "0ms" }}
                  onClick={() => {
                    setActiveSection(item.id);
                    setMobileOpen(false);
                    scrollToSection(item.id);
                  }}
                  className={`cursor-pointer rounded-2xl px-4 py-3 text-left text-sm font-display font-medium transition-[background-color,color,opacity,translate] duration-300 ${
                    mobileOpen ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"
                  } ${
                    active
                      ? "bg-primary/12 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
