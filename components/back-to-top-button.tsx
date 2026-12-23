"use client";

import { useEffect, useState } from "react";

export function BackToTopButton({ onLaunch }: { onLaunch: () => void }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setIsVisible(window.scrollY > 520);
    };
    const handleScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <button
      type="button"
      onClick={onLaunch}
      aria-label="Back to top"
      disabled={!isVisible}
      className="ping-pack"
    >
      <span aria-hidden="true">Back to top</span>
    </button>
  );
}
