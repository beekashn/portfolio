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
      className="spider-button group relative mt-2 inline-flex cursor-pointer touch-manipulation justify-self-start rounded-full font-(family-name:--font-display) text-[.9375rem] leading-none font-medium whitespace-nowrap text-foreground focus-visible:outline-offset-3 md:mt-0"
    >
      <span ref={faceRef} className="inline-flex h-11 items-center gap-2 rounded-full border border-border-strong pr-4 pl-1 transition-colors group-hover:border-primary group-aria-current:border-primary">
        <Mail aria-hidden="true" className="size-[34px] rounded-full bg-primary p-2 text-primary-foreground" />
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
