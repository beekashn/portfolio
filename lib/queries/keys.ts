export const keys = {
  progress: ["session", "progress"] as const,
  opening: ["opening"] as const,
  weather: ["pokhara"] as const,
  players: ["ctf"] as const,
  profile: (user: string) => ["ctf", user, "profile"] as const,
  stats: (user: string, season: number) => ["ctf", user, "stats", season] as const,
  board: (user: string | null, season: number) => ["ctf", user, "board", season] as const,
  signal: (user: string) => ["ctf", user, "signal"] as const,
  vault: (user: string) => ["ctf", user, "vault"] as const,
  community: (user: string | null) => ["ctf", user, "community"] as const,
};

export async function readJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Request failed (" + response.status + ")");
  return response.json();
}
