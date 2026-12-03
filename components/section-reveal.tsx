"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, EASE_OUT, FULL_MOTION, REDUCED_MOTION } from "@/lib/gsap";

type SectionRevealProps = {
  children: React.ReactNode;
  className?: string;
};

/**
 * Reveals every `[data-reveal]` element inside it with a stagger as it scrolls
 * into view. Those elements start hidden via CSS (see globals.css) so there is
 * no flash of content before hydration.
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
        ScrollTrigger.batch(items, {
          start: "top 88%",
          once: true,
          onEnter: (batch) =>
            gsap.fromTo(
              batch,
              { autoAlpha: 0, y: 28 },
              { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.09, ease: EASE_OUT, overwrite: true, clearProps: "transform" },
            ),
        });
      });

      mm.add(REDUCED_MOTION, () => {
        gsap.set(items, { autoAlpha: 1 });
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
