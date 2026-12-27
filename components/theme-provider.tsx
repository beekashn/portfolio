"use client";

import {
  ThemeProvider as NextThemesProvider,
  useTheme,
  type ThemeProviderProps,
} from "next-themes";
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { pokharaMidnight, skyAt, skyDay, type Sky } from "@/lib/pokhara-sky";

type SkyClock = {
  now: number | null;
  sky: Sky | null;
  preview: number | null;
  seek: (minutes: number | null) => void;
  manual: boolean;
  live: () => void;
};

const SkyContext = createContext<SkyClock | null>(null);
export function usePokharaSky() {
  return useContext(SkyContext)!;
}

function SkyProvider({ children, force }: { children: ReactNode; force: (theme?: string) => void }) {
  const { theme, setTheme } = useTheme();
  const [now, setNow] = useState<number | null>(null);
  const [preview, seek] = useState<number | null>(null);
  useEffect(() => {
    let timer: number | undefined;
    function refresh() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const time = Date.now();
      setNow(time);
      // Align sky updates to :00 and :30 so the displayed minute changes on time.
      timer = window.setTimeout(refresh, 30_000 - time % 30_000);
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const midnight = now === null ? null : pokharaMidnight(now);
  const day = useMemo(() => midnight === null ? null : skyDay(midnight), [midnight]);
  // Wait for the first client clock tick before exposing a browser-only theme preference.
  const manual = now !== null && (theme === "light" || theme === "dark");
  const time = preview !== null && day ? day.midnight + preview * 60_000 : now;
  const mode = manual && preview === null ? theme : undefined;
  const sky = useMemo(() => day && time !== null ? skyAt(day, time, mode) : null, [day, time, mode]);
  // Only explicit choices go into next-themes storage. Scrubbing never overwrites a preference.
  const forced = sky && !mode ? sky.night ? "dark" : "light" : undefined;
  useLayoutEffect(() => force(forced), [force, forced]);

  function live() {
    seek(null);
    setNow(Date.now());
    setTheme("system");
  }

  return <SkyContext value={{ now, sky, preview, seek, manual, live }}>{children}</SkyContext>;
}

function subscribe() {
  return () => {};
}

export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

export function ThemeProvider({ children, scriptProps, ...props }: ThemeProviderProps) {
  const [forced, force] = useState<string>();
  const hydrated = useHydrated();
  // Only the initial HTML needs the pre-paint script. Client mounts use the provider's effects.
  return (
    <NextThemesProvider
      {...props}
      forcedTheme={forced}
      scriptProps={hydrated ? { ...scriptProps, type: "text/plain" } : scriptProps}
    >
      <SkyProvider force={force}>{children}</SkyProvider>
    </NextThemesProvider>
  );
}
