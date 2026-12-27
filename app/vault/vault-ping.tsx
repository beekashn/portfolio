"use client";

import dynamic from "next/dynamic";
import { useLayoutEffect, useRef, useState } from "react";

const Ping = dynamic(() => import("@/components/ping").then(module => module.Ping), { ssr: false });

export function VaultPing() {
  const guide = useRef<HTMLDivElement>(null);
  const [section, setSection] = useState("orbit");

  useLayoutEffect(() => {
    const root = guide.current!;
    const rewards = document.getElementById("rewards")!;
    let frame = 0;

    function updateSection() {
      frame = 0;
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      setSection(atBottom || rewards.getBoundingClientRect().top <= window.innerHeight * .35 ? "rewards" : "orbit");
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(updateSection);
    }
    function dismiss(event: Event) {
      if (event.target instanceof Element && event.target.matches("#letter, #rewards dialog")) {
        root.querySelectorAll<HTMLElement>(":popover-open").forEach(panel => panel.hidePopover());
      }
    }
    updateSection();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("beforetoggle", dismiss, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("beforetoggle", dismiss, true);
    };
  }, []);

  return <div className="vault-guide" ref={guide} data-section={section}><Ping section={section} /></div>;
}
