import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Leaderboard, PlayerProfile } from "@/lib/hunt-badges";
import type { Progress } from "@/lib/hunt-terminal";
import { keys, readJson } from "./keys";

export type Statistics = {
  startedAt: string | null;
  estimated: boolean;
  asOf: string;
  attempts: number;
  correct: number;
  missions: { id: number; title: string; tried: number; solved: number }[];
};

export function useHuntStats(username: string, seasonId = 1) {
  const { data, isError, refetch } = useQuery({
    queryKey: keys.stats(username, seasonId),
    queryFn: ({ signal }) => readJson<Statistics>("/api/hunt/stats?seasonId=" + seasonId, signal),
  });
  return { stats: isError ? "error" as const : data, refresh: () => void refetch() };
}

export function useProfile(username: string | undefined) {
  return useQuery({
    queryKey: keys.profile(username ?? ""),
    enabled: !!username,
    queryFn: async ({ signal }) => {
      const profile = await readJson<PlayerProfile>("/api/hunt/profile", signal);
      if (profile.username !== username) throw new Error("Account changed");
      return profile;
    },
  });
}

export function useRankings(username: string | null, season: number, page: number) {
  return useQuery({
    queryKey: [...keys.board(username, season), page],
    queryFn: ({ signal }) => readJson<Leaderboard>(`/api/hunt/leaderboard?seasonId=${season}&page=${page}`, signal),
    staleTime: 30_000,
  });
}

export function useListing(username: string | undefined) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (choice: { seasonId: number; listed: boolean }) => {
      const response = await fetch("/api/hunt/leaderboard", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(choice),
      });
      if (response.status === 401) return false;
      if (!response.ok) throw new Error("Visibility update failed");
      return true;
    },
    onSuccess: async (saved, { seasonId, listed }) => {
      if (!saved || !username) return;
      const profile = keys.profile(username);
      await client.cancelQueries({ queryKey: profile });
      client.setQueryData<PlayerProfile>(profile, old => old && ({
        ...old, seasons: old.seasons.map(s => s.id === seasonId ? { ...s, listed } : s),
      }));
      if (seasonId === 1) {
        client.setQueryData<Progress | null>(keys.progress, old => old?.username === username ? { ...old, listed } : old);
      }
      await client.invalidateQueries({ queryKey: keys.board(username, seasonId) });
    },
  });
}
