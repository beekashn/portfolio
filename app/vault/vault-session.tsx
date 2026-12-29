"use client";

import { createContext, useEffect, type CSSProperties, type ReactNode } from "react";
import { useVault, useEquipSkin } from "@/lib/queries/vault";
import { finishes } from "@/lib/ctf/endings";
import { PingFinish } from "@/components/hunt-trace";

export const EquipSkin = createContext<{ equip: ReturnType<typeof useEquipSkin>; skins: string[] } | null>(null);

// A tab can outlive its session or be restored after a different player signs in.
export default function VaultSession({ username, completedAt, initialSkin, initialSkins, children }: {
  username: string; completedAt: string; initialSkin: string; initialSkins: string[]; children: ReactNode;
}) {
  const { data: { skin, skins }, refetch, isError } = useVault(username, completedAt, {
    skin: initialSkin, skins: initialSkins,
  });
  const equip = useEquipSkin(username);

  useEffect(() => {
    if (isError) window.location.reload();
  }, [isError]);

  useEffect(() => {
    function restored(event: PageTransitionEvent) {
      if (event.persisted) void refetch();
    }
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, [refetch]);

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
