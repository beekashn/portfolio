import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Beacon, BeaconAction } from "@/lib/ctf/community";
import { keys, readJson } from "./keys";

const url = "/api/hunt/community";

export function useBeacon(username: string | null, week: number, hint: number) {
  return useQuery({
    queryKey: [...keys.community(username), week, hint],
    queryFn: async ({ signal }) => {
      const data = await readJson<Beacon | null>(`${url}?week=${week}&hint=${hint}`, signal);
      return { data, received: Date.now() };
    },
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchInterval: ({ state }) => {
      if (state.status === "error") return Math.min(120_000, 5000 * 2 ** (state.errorUpdateCount - 1));
      const reading = state.data;
      if (!reading?.data?.next) return 30_000;
      const boundary = reading.received + reading.data.next - reading.data.now;
      return Math.min(30_000, Math.max(250, boundary - Date.now()));
    },
  });
}

export function useBeaconAction(username: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (action: BeaconAction) => {
      const response = await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action),
      });
      if (response.status === 401) return "unauthorized";
      const result = await response.json();
      if (!result?.status) throw new Error("Event unavailable");
      return result.status as string;
    },
    onSettled: async status => {
      if (username && (status === "credited" || status === "already")) {
        void client.invalidateQueries({ queryKey: keys.progress });
        void client.invalidateQueries({ queryKey: keys.vault(username) });
      }
      await client.invalidateQueries({ queryKey: keys.community(username) });
    },
  });
}
