"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useGSAP(() => {
    const bar = barRef.current;
    if (!bar) return;

    // Writes the transform directly; no React re-render on scroll.
    const setScale = gsap.quickSetter(bar, "scaleX");
    setScale(0);

    ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => setScale(self.progress),
      onRefresh: (self) => setScale(self.progress),
    });
  });

  return (
    <div aria-hidden="true" className="progress">
      <div ref={barRef} className="progress__bar" />
    </div>
  );
}
