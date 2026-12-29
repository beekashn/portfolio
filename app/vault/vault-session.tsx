"use client";

import { createContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { finishes } from "@/lib/ctf/endings";
import { PingFinish } from "@/components/hunt-trace";

export const EquipSkin = createContext<{ equip: (skin: string) => Promise<void>; skins: string[] } | null>(null);

// A tab can outlive its session or be restored after a different player signs in.
export default function VaultSession({ username, completedAt, initialSkin, initialSkins, children }: {
  username: string; completedAt: string; initialSkin: string; initialSkins: string[]; children: ReactNode;
}) {
  const [skin, setSkin] = useState(initialSkin);
  const [skins, setSkins] = useState(initialSkins);
  const check = useRef<AbortController | null>(null);

  async function equip(next: string) {
    const response = await fetch("/api/hunt/vault", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skin: next }),
    });
    if (!response.ok || (await response.json()).skin !== next) throw new Error("Skin unavailable");
    check.current?.abort();
    setSkin(next);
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
        else { setSkin(data.skin); setSkins(data.skins); }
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
    <PingFinish value={skin}>
      <EquipSkin value={{ equip, skins }}>
        <main className="vault" style={{ "--finish": finishes.find(e => e.id === skin)?.color } as CSSProperties}>
          {children}
        </main>
      </EquipSkin>
    </PingFinish>
  );
}
