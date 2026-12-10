"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { scrollToTop } from "@/lib/scroll-to-section";

export function BackToTopButton() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setIsVisible(window.scrollY > 520);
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

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      tabIndex={isVisible ? 0 : -1}
      data-visible={isVisible}
      className="inline-flex cursor-pointer touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-md border border-border-strong bg-background font-(family-name:--font-display) text-base leading-none font-medium tracking-[-.005em] text-foreground no-underline shadow-sm hover:-translate-y-px active:translate-y-0.5 motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-55 aria-busy:cursor-progress [&_svg]:size-4 [&_svg]:shrink-0 w-11 min-h-11 px-0 pointer-events-none fixed right-6 bottom-6 z-(--z-raised) translate-y-2 opacity-0 transition-all data-[visible=true]:pointer-events-auto data-[visible=true]:translate-y-0 data-[visible=true]:opacity-100 motion-reduce:transition-none"
    >
      <ArrowUp aria-hidden="true" />
    </button>
  );
}
