"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { attachSpiderWeb } from "./spider-web";

export function SpiderButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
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
      onClick={onClick}
      className="relative cursor-pointer touch-manipulation rounded-full focus-visible:outline-offset-3"
    >
      <span ref={faceRef}>{children}</span>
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
