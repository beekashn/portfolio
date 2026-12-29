import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { keys, readJson } from "./keys";
import { gameRequest } from "./gameplay";

type Finishes = { skin: string; skins: string[] };

export function useVault(username: string, completedAt: string, initialData: Finishes) {
  return useQuery({
    queryKey: [...keys.vault(username), completedAt],
    queryFn: async ({ signal }): Promise<Finishes> => {
      const data = await readJson<Finishes & { username: string; completedAt: string }>("/api/hunt/vault", signal);
      if (data.username !== username || data.completedAt !== completedAt) throw new Error("Vault session changed");
      return { skin: data.skin, skins: data.skins };
    },
    initialData,
    staleTime: 300_000,
    gcTime: 0,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
}

export function useEquipSkin(username: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (skin: string) => {
      const response = await gameRequest("vault", { skin });
      if (!response.ok || (await response.json()).skin !== skin) throw new Error("Skin unavailable");
    },
    onSuccess: async (_, skin) => {
      const filter = { queryKey: keys.vault(username) };
      await client.cancelQueries(filter);
      client.setQueriesData<Finishes>(filter, data => data && { ...data, skin });
      void client.invalidateQueries({ queryKey: keys.progress });
    },
  });
}
