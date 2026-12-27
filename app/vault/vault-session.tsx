"use client";

import { createContext, useEffect, useRef, useState, type ReactNode } from "react";
import { GoldenPing } from "@/components/hunt-trace";

export const EquipSkin = createContext<((golden: boolean) => Promise<void>) | null>(null);

// A tab can outlive its session or be restored after a different player signs in.
export default function VaultSession({ username, completedAt, initialGolden, children }: {
  username: string; completedAt: string; initialGolden: boolean; children: ReactNode;
}) {
  const [golden, setGolden] = useState(initialGolden);
  const check = useRef<AbortController | null>(null);

  async function equip(next: boolean) {
    const response = await fetch("/api/hunt/vault", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ golden: next }),
    });
    if (!response.ok || (await response.json()).golden !== next) throw new Error("Skin unavailable");
    check.current?.abort();
    setGolden(next);
  }

  useEffect(() => {
    async function recheck() {
      check.current?.abort();
      if (document.hidden) return;
      const controller = new AbortController();
      check.current = controller;
      try {
        const response = await fetch("/api/hunt/vault", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Vault unavailable");
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (data.username !== username || data.completedAt !== completedAt) window.location.reload();
        else setGolden(data.golden);
      } catch {
        if (!controller.signal.aborted) window.location.reload();
      }
    }
    function restored(event: PageTransitionEvent) {
      if (event.persisted) void recheck();
    }
    window.addEventListener("pageshow", restored);
    document.addEventListener("visibilitychange", recheck);
    return () => {
      check.current?.abort();
      window.removeEventListener("pageshow", restored);
      document.removeEventListener("visibilitychange", recheck);
    };
  }, [username, completedAt]);
  return (
    <GoldenPing value={golden}>
      <EquipSkin value={equip}>
        <main className="vault">{children}</main>
      </EquipSkin>
    </GoldenPing>
  );
}
