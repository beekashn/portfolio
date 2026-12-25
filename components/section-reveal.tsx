"use client";

import { useRef } from "react";
import { gsap, useGSAP, EASE_OUT, FULL_MOTION } from "@/lib/gsap";

type SectionRevealProps = {
  children: React.ReactNode;
  className?: string;
};

export function SectionReveal({ children, className }: SectionRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const items = gsap.utils.toArray<HTMLElement>("[data-reveal]", root);
      if (items.length === 0) return;
      const mm = gsap.matchMedia();

      mm.add(FULL_MOTION, (context) => {
        // Leave content already in view untouched, including visits to a section link.
        let initial = true;
        const observer = new IntersectionObserver((entries) => {
          const batch: Element[] = [];
          for (const entry of entries) {
            if (!entry.isIntersecting) {
              if (initial && entry.boundingClientRect.top > 0) batch.push(entry.target);
              continue;
            }
            observer.unobserve(entry.target);
            if (!initial) batch.push(entry.target);
          }
          if (initial) {
            initial = false;
            if (batch.length) context.add(() => gsap.set(batch, { opacity: 0 }));
            return;
          }
          if (!batch.length) return;
          context.add(() => {
            gsap.fromTo(batch, { opacity: 0, y: 12 }, {
              opacity: 1,
              y: 0,
              duration: 0.5,
              stagger: 0.06,
              ease: EASE_OUT,
              clearProps: "transform,opacity",
            });
          });
        }, { rootMargin: `0px 0px -${Math.round(window.innerHeight * .1)}px` });
        items.forEach(item => observer.observe(item));
        return () => observer.disconnect();
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
