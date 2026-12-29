import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Progress } from "@/lib/hunt-terminal";
import { keys } from "./keys";

async function parseProgress(response: Response): Promise<Progress | null> {
  if (!response.ok) throw new Error("Progress unavailable");
  const data = await response.json();
  return data.username ? data : null;
}

export const progressQuery = queryOptions({
  queryKey: keys.progress,
  queryFn: ({ signal }) => fetch("/api/hunt", { signal, cache: "no-store" }).then(parseProgress),
  staleTime: 15_000,
  gcTime: 0,
});

// Starting the timer must always be an explicit action, even after a cache miss.
export function useStartRun() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => fetch("/api/hunt", { method: "POST", cache: "no-store" }).then(parseProgress),
    onSuccess: player => {
      if (player) void client.invalidateQueries({ queryKey: keys.stats(player.username, 1) });
    },
  });
}

export function useSignalPreview(username: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.signal(username),
    queryFn: async ({ signal }) => {
      const { previewSignal } = await import("@/lib/ctf/terminal");
      return previewSignal(username, signal);
    },
    enabled,
    staleTime: 15_000,
  });
}
