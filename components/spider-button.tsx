"use client";

import { Mail } from "lucide-react";
import { useEffect, useRef } from "react";
import { attachSpiderWeb } from "./spider-web";

export function SpiderButton({ active, onClick }: { active: boolean; onClick: () => void }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const faceRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const button = buttonRef.current!;
    const face = faceRef.current!;
    const canvas = canvasRef.current!;
    const motion = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let detach: (() => void) | undefined;
    const sync = () => {
      detach?.();
      detach = motion.matches ? attachSpiderWeb(button, face, canvas) : undefined;
    };
    sync();
    motion.addEventListener("change", sync);
    return () => {
      motion.removeEventListener("change", sync);
      detach?.();
    };
  }, []);

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-current={active || undefined}
      onClick={onClick}
      className="spider-button group relative hidden cursor-pointer touch-manipulation rounded-full font-(family-name:--font-display) text-[.9375rem] leading-none font-semibold whitespace-nowrap text-primary-foreground focus-visible:outline-offset-3 md:inline-flex lg:ml-2"
    >
      <span ref={faceRef} className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 transition-[background-color,box-shadow] group-hover:bg-signal-hover dark:group-hover:bg-signal-foreground group-aria-current:ring-2 group-aria-current:ring-signal/35 group-aria-current:ring-offset-2 group-aria-current:ring-offset-background">
        <Mail aria-hidden="true" size={17} />
        Get in touch
      </span>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        width={0}
        height={0}
        className="spider-web pointer-events-none absolute top-1/2 left-1/2 z-10 max-w-none -translate-1/2"
      />
    </button>
  );
}
