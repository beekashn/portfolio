"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { usePokharaSky } from "./theme-provider";

function subscribe() {
  return () => {};
}

export function useThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const { sky, seek } = usePokharaSky();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const isDark = mounted && (sky?.night ?? resolvedTheme === "dark");

  async function toggleTheme(button: HTMLButtonElement, beforeChange?: () => void) {
    function update() {
      beforeChange?.();
      seek(null);
      setTheme(sky && sky.naturalNight !== isDark ? "system" : isDark ? "light" : "dark");
    }

    if (
      !mounted ||
      !document.startViewTransition ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      update();
      return;
    }

    const rect = button.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;
    const transition = document.startViewTransition(() => flushSync(update));
    try {
      await transition.ready;
    } catch {
      // A second transition can skip the reveal while the theme update still runs.
      return;
    }
    const endRadius = Math.hypot(
      Math.max(originX, window.innerWidth - originX),
      Math.max(originY, window.innerHeight - originY),
    );

    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${originX}px ${originY}px)`,
          `circle(${endRadius}px at ${originX}px ${originY}px)`,
        ],
        filter: ["brightness(1.08)", "brightness(1)"],
        opacity: [0.82, 1],
      },
      {
        duration: 720,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        pseudoElement: "::view-transition-new(root)",
      },
    );
  }

  return { mounted, isDark, toggleTheme };
}

export function ThemeToggle() {
  const { mounted, isDark, toggleTheme } = useThemeToggle();

  return (
    <button
      data-ping-theme
      type="button"
      onClick={event => void toggleTheme(event.currentTarget)}
      className="inline-flex size-11 cursor-pointer touch-manipulation items-center justify-center rounded-full border-0 bg-transparent p-0 text-foreground transition-colors duration-200 hover:bg-muted active:bg-border [&_svg]:size-4.5 [&_svg]:shrink-0"
      aria-label={mounted ? (isDark ? "Switch to light theme" : "Switch to dark theme") : "Toggle theme"}
    >
      {mounted ? (
        isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />
      ) : (
        <span style={{ width: 16, height: 16 }} aria-hidden="true" />
      )}
    </button>
  );
}
