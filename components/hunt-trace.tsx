"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { progressQuery } from "@/lib/queries/progress";
import type { Progress } from "@/lib/hunt-terminal";

export type MissionState = Progress | null | "error" | undefined;
export const HuntProgress = createContext<MissionState>(undefined);

export const PingFinish = createContext("classic");

export function HuntProvider({ initial, children }: { initial: Progress | null; children: ReactNode }) {
  // The terminal explicitly refreshes the session on open, sign-in and tab restore.
  const query = useQuery({ ...progressQuery, initialData: initial, enabled: false });
  const player = query.isError ? "error" : query.data;
  return (
    <HuntProgress value={player}>
      <PingFinish value={player && player !== "error" ? player.skin : "classic"}>{children}</PingFinish>
    </HuntProgress>
  );
}

export function HuntTrace({ stop }: { stop: string }) {
  const player = useContext(HuntProgress);
  if (!player || player === "error") return null;
  const trace = player.briefing?.traces?.[stop];
  return trace ? <code className="hunt-trace">Ping / {trace}</code> : null;
}
