"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SpiderButton } from "@/components/spider-button";
import { Ping } from "@/components/ping";
import { ThemeToggle } from "@/components/theme-toggle";
import { pingPreference, savePingPreference, subscribeToPingPreferences } from "@/lib/ping";
import { navItems, sectionNumber } from "@/lib/site-data";
import { scrollToSection, scrollToTop } from "@/lib/scroll-to-section";
import { ArrowUpRight, Bot, ChevronRight, Mail, Menu, ScanText, X } from "lucide-react";

const mobileRow = "group flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-left font-(family-name:--font-display) text-[.9375rem] leading-tight font-medium text-subtle transition-colors hover:bg-muted hover:text-foreground active:bg-border focus-visible:-outline-offset-2";

export function SiteHeader({ onFocusMode }: { onFocusMode: () => void }) {
  const [activeSection, setActiveSection] = useState("home");
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pingHidden = useSyncExternalStore(subscribeToPingPreferences, () => pingPreference("hidden"), () => null);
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
    setMobileOpen(false);
    scrollToTop();
  };

  function navigate(id: string) {
    setMobileOpen(false);
    scrollToSection(id);
  }

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 16);

      // Use a single viewport line so the same position always selects the same link.
      const line = window.innerHeight * 0.35;
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      const active = navItems.findLast(({ id }) => {
        const bounds = document.getElementById(id)?.getBoundingClientRect();
        return bounds && bounds.height > 0 && (atBottom || bounds.top <= line);
      });
      setActiveSection(active?.id ?? "home");
    };
    const handleScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header
      data-site-header
      ref={headerRef}
      className="group/header fixed inset-x-0 top-0 z-(--z-sticky-nav) data-[floating=true]:pointer-events-none"
      data-menu-open={mobileOpen}
      data-floating={scrolled}
    >
      {/* Past the top of the page the bar detaches into a floating pill. */}
      <div className="pointer-events-auto mx-auto flex h-(--header-h) w-full max-w-(--container) items-center gap-4 rounded-full border border-transparent px-(--gutter) transition-[max-width,height,margin,padding,background-color,border-color,box-shadow] duration-500 ease-out group-data-[floating=true]/header:mt-3 group-data-[floating=true]/header:h-14 group-data-[floating=true]/header:max-w-[min(68rem,calc(100%-1.5rem))] group-data-[floating=true]/header:border-border group-data-[floating=true]/header:bg-background group-data-[floating=true]/header:pr-2 group-data-[floating=true]/header:pl-3 group-data-[floating=true]/header:shadow-[0_12px_32px_-16px_rgb(0_0_0/.45)] motion-reduce:transition-none md:grid md:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)] md:h-19 md:group-data-[floating=true]/header:h-15 md:group-data-[floating=true]/header:pl-4">
        <button
          type="button"
          onClick={handleHomeClick}
          aria-label="Bikash Basaula, back to top"
          className="inline-flex min-h-11 cursor-pointer items-center gap-3 border-0 bg-transparent p-0 font-(family-name:--font-display) text-lg leading-none font-semibold tracking-[-.02em] whitespace-nowrap text-foreground focus-visible:outline-offset-4 [&_img]:size-7 [&_img]:shrink-0 [&_img]:rounded-full [&_img]:object-cover"
        >
          <Image src="/bikash-avatar.webp" alt="" width={32} height={32} priority className="md:outline md:outline-offset-2 md:outline-border-strong" />
          <span>Bikash<span className="max-[27rem]:hidden md:max-[60rem]:hidden"> Basaula</span><span className="text-signal-foreground min-[27rem]:max-md:hidden">.</span></span>
        </button>

        <nav aria-label="Primary" className="hidden items-center gap-1 rounded-full border border-border bg-secondary px-1 transition-colors group-data-[floating=true]/header:border-transparent group-data-[floating=true]/header:bg-transparent md:flex">
          {navItems.map((item) => {
            if (item.id === "contact") return null;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "true" : undefined}
                onClick={() => navigate(item.id)}
                className="group inline-flex min-h-11 cursor-pointer items-center px-4 font-(family-name:--font-display) text-[.9375rem] font-medium whitespace-nowrap text-subtle transition-colors hover:text-foreground aria-current:text-foreground"
              >
                <span className="relative leading-5 after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-signal after:transition-transform group-aria-current:after:scale-x-100 motion-reduce:after:transition-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="header-actions ml-auto flex items-center md:gap-1">
          <button type="button" className="focus-shortcut" onClick={onFocusMode} aria-label="Focus Mode">
            <ScanText size={18} aria-hidden="true" />
            <span>Focus Mode</span>
          </button>
          <Ping section={activeSection} hidden={pingHidden} />
          {pingHidden && (
            <button
              type="button"
              className="show-ping inline-flex size-11 cursor-pointer touch-manipulation items-center justify-center rounded-full hover:bg-muted active:bg-border md:hidden"
              aria-label="Show Ping"
              title="Show Ping"
              onClick={() => {
                setMobileOpen(false);
                savePingPreference("hidden", false);
              }}
            >
              <Bot size={18} aria-hidden="true" />
            </button>
          )}
          <span aria-hidden="true" className="hidden h-4 w-px bg-border-strong md:block" />
          <ThemeToggle />
          <SpiderButton active={activeSection === "contact"} onClick={() => navigate("contact")} />
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex size-11 cursor-pointer touch-manipulation items-center justify-center rounded-full border-0 bg-transparent p-0 text-foreground transition-colors duration-200 hover:bg-muted active:bg-border [&_svg]:size-4.5 [&_svg]:shrink-0 relative md:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            <Menu className="absolute transition-all in-aria-expanded:scale-80 in-aria-expanded:-rotate-45 in-aria-expanded:opacity-0" width={18} height={18} aria-hidden="true" />
            <X className="absolute transition-all in-aria-[expanded=false]:scale-80 in-aria-[expanded=false]:-rotate-45 in-aria-[expanded=false]:opacity-0" width={18} height={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => setMobileOpen(false)}
        className="pointer-events-none fixed inset-0 -z-10 bg-black/25 opacity-0 backdrop-blur-[3px] transition-opacity group-data-[menu-open=true]/header:pointer-events-auto group-data-[menu-open=true]/header:opacity-100 motion-reduce:transition-none md:hidden"
      />
      <div id="mobile-menu" inert={!mobileOpen} data-open={mobileOpen} className="pointer-events-none absolute inset-x-3 top-full mt-2 max-h-[calc(100dvh-5.5rem)] origin-top-right -translate-y-1 scale-[.98] overflow-y-auto overscroll-contain rounded-3xl border border-border bg-background opacity-0 shadow-xl transition-[opacity,translate,scale] duration-200 ease-out data-[open=true]:pointer-events-auto data-[open=true]:translate-y-0 data-[open=true]:scale-100 data-[open=true]:opacity-100 motion-reduce:transition-none md:hidden">
        <nav aria-label="Mobile" className="grid p-2">
          <button type="button" onClick={onFocusMode} className={`${mobileRow} mb-1 bg-muted text-foreground`}>
            <ScanText size={17} aria-hidden="true" className="text-signal-foreground" />
            Focus Mode
            <ArrowUpRight size={16} aria-hidden="true" className="ml-auto" />
          </button>
          {navItems.map((item) => {
            const contact = item.id === "contact";
            return (
              <button
                key={item.id}
                type="button"
                aria-current={activeSection === item.id ? "true" : undefined}
                onClick={() => navigate(item.id)}
                className={`${mobileRow} ${contact ? "mt-1 bg-muted" : "aria-current:bg-accent aria-current:text-signal-foreground"}`}
              >
                {contact ? <Mail size={16} aria-hidden="true" /> : (
                  <span aria-hidden="true" className="w-4 font-(family-name:--font-code) text-[.6875rem] text-muted-foreground group-aria-current:text-inherit">
                    {sectionNumber(item.id)}
                  </span>
                )}
                {contact ? "Get in touch" : item.label}
                <ChevronRight size={15} aria-hidden="true" className="ml-auto opacity-60 group-aria-current:opacity-100" />
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
