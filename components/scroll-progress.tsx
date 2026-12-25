"use client";

import { useEffect, useRef } from "react";

const progress = (y: number, distance: number) => Math.min(1, Math.max(0, y / Math.max(1, distance)));

if (process.env.NODE_ENV === "development") {
  console.assert(progress(-10, 800) === 0 && progress(400, 800) === .5 && progress(900, 800) === 1 &&
    progress(0, 0) === 0, "Scroll progress stays within bounds during overscroll and layout changes.");
}

export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const bar = barRef.current!;
    let pageHeight = 1;

    function update() {
      bar.style.scale = `${progress(window.scrollY, pageHeight)} 1`;
    }

    function measure() {
      pageHeight = document.documentElement.scrollHeight - window.innerHeight;
      update();
    }
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-(--z-modal) h-0.5">
      <div ref={barRef} className="h-full origin-left scale-x-0 bg-signal" />
    </div>
  );
}
