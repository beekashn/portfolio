"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, EASE_OUT, FULL_MOTION } from "@/lib/gsap";

type SectionRevealProps = {
  children: React.ReactNode;
  className?: string;
};

/**
 * Settles every `[data-reveal]` element inside it as it scrolls into view.
 * Content is visible by default: only elements still below the fold are
 * hidden, and only once this script runs, so nothing on screen blinks and
 * the page reads fine without JavaScript or with reduced motion.
 */
export function SectionReveal({ children, className }: SectionRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const items = gsap.utils.toArray<HTMLElement>("[data-reveal]", root);
      if (items.length === 0) return;
      const mm = gsap.matchMedia();

      mm.add(FULL_MOTION, () => {
        const pending = items.filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);
        if (pending.length === 0) return;

        gsap.set(pending, { autoAlpha: 0, y: 12 });
        ScrollTrigger.batch(pending, {
          start: "top 90%",
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              duration: 0.5,
              stagger: 0.06,
              ease: EASE_OUT,
              overwrite: true,
              clearProps: "transform,opacity,visibility",
            }),
        });
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
