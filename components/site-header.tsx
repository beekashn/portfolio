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

  // Header rule: only re-render when the threshold is crossed.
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

  const activeLabel = navItems.find((item) => item.id === activeSection)?.label;

  return (
    <header ref={headerRef} className="site-header" data-scrolled={scrolled || mobileOpen}>
      <div className="container header__bar">
        <button
          type="button"
          onClick={handleHomeClick}
          aria-label="Bikash Basaula, back to top"
          className="brand"
        >
          <Image src="/favicon.ico" alt="" width={28} height={28} priority />
          <span className="brand__name">Bikash Basaula</span>
        </button>

        {/* Where you are on the page, read like a path. The nav below carries
            the same state for assistive tech, so this stays decorative. */}
        {activeLabel && (
          <span className="header__path" aria-hidden="true">
            / {activeLabel}
          </span>
        )}

        <nav aria-label="Primary" className="header__nav">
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
                className="nav-link"
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="header__actions">
          <button
            type="button"
            onClick={() => scrollToSection("contact")}
            className="key key--primary key--compact header__talk"
          >
            Let&apos;s talk
          </button>
          <ThemeToggle />
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="key key--icon menu-button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            <Menu className="menu-button__open" width={18} height={18} aria-hidden="true" />
            <X className="menu-button__close" width={18} height={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile menu: always rendered so it can animate; inert while closed */}
      <div id="mobile-menu" inert={!mobileOpen} data-open={mobileOpen} className="mobile-menu">
        <nav aria-label="Mobile" className="container">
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
                className="mobile-link"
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
