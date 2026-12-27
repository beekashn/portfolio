"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { Progress } from "@/lib/hunt-terminal";

export type MissionState = Progress | null | "error" | undefined;
export const HuntProgress = createContext<[MissionState, (player: MissionState) => void]>([undefined, () => {}]);

export function HuntProvider({ children }: { children: ReactNode }) {
  const state = useState<MissionState>();
  return <HuntProgress value={state}>{children}</HuntProgress>;
}

export function HuntTrace({ stop }: { stop: string }) {
  const [player] = useContext(HuntProgress);
  if (!player || player === "error") return null;
  const trace = player.briefing?.traces?.[stop];
  return trace ? <code className="hunt-trace">Ping / {trace}</code> : null;
}
