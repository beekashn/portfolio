"use client";

import { useEffect } from "react";

// A tab can outlive its session or be restored after a different player signs in.
export default function VaultSession({ username, completedAt }: { username: string; completedAt: string }) {
  useEffect(() => {
    let request: AbortController | undefined;
    async function recheck() {
      request?.abort();
      if (document.hidden) return;
      const controller = new AbortController();
      request = controller;
      try {
        const response = await fetch("/api/hunt/vault", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Vault unavailable");
        const data = await response.json();
        if (data.username !== username || data.completedAt !== completedAt) window.location.reload();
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
      request?.abort();
      window.removeEventListener("pageshow", restored);
      document.removeEventListener("visibilitychange", recheck);
    };
  }, [username, completedAt]);
  return null;
}
