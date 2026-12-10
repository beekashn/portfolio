"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useGSAP(() => {
    const bar = barRef.current;
    if (!bar) return;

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
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-(--z-modal) h-0.5">
      <div ref={barRef} className="h-full origin-left scale-x-0 bg-signal" />
    </div>
  );
}
