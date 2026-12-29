"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { Progress } from "@/lib/hunt-terminal";

export type MissionState = Progress | null | "error" | undefined;
export const HuntProgress = createContext<[MissionState, (player: MissionState) => void]>([undefined, () => {}]);

export const PingFinish = createContext("classic");

export function HuntProvider({ initial, children }: { initial: Progress | null; children: ReactNode }) {
  const state = useState<MissionState>(initial);
  const player = state[0];
  return (
    <HuntProgress value={state}>
      <PingFinish value={player && player !== "error" ? player.skin : "classic"}>{children}</PingFinish>
    </HuntProgress>
  );
}

export function HuntTrace({ stop }: { stop: string }) {
  const [player] = useContext(HuntProgress);
  if (!player || player === "error") return null;
  const trace = player.briefing?.traces?.[stop];
  return trace ? <code className="hunt-trace">Ping / {trace}</code> : null;
}
