import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { HuntReply, Progress } from "@/lib/hunt-terminal";
import { keys, readJson } from "./keys";

type Opening = Required<Pick<HuntReply, "ping" | "output" | "packets" | "instructions">>;
export type GameRequest = (action: string, body?: Record<string, unknown>) => Promise<Response>;

export function gameRequest(action: string, body?: Record<string, unknown>, signal?: AbortSignal) {
  return fetch("/api/hunt/" + action, {
    method: action === "vault" ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), signal, cache: "no-store",
  });
}

export function useGameplay() {
  const client = useQueryClient();
  // Pass a one-shot callback so submitted flags never become mutation keys or serializable variables.
  const { mutateAsync, reset } = useMutation({ mutationFn: (send: () => Promise<Response>) => send() });
  const send = useCallback<GameRequest>(async (action, body) => {
    const user = client.getQueryData<Progress | null>(keys.progress)?.username;
    const response = await mutateAsync(() => gameRequest(action, body)).finally(reset);
    if (!user || client.getQueryData<Progress | null>(keys.progress)?.username !== user) return response;

    const season = body?.seasonId === 2 ? 2 : 1;
    if (!response.ok && response.status !== 409) return response;
    const invalidate = (queryKey: readonly unknown[]) => void client.invalidateQueries({ queryKey });
    if (action === "submit" || action === "replay" || action === "archive" || action === "start") {
      invalidate(keys.stats(user, season));
    }
    if (action === "submit") invalidate(keys.board(user, season));
    if (action === "confirm" || action === "vault" || action === "submit") invalidate(keys.vault(user));
    if (season === 2 && action !== "hint") invalidate(keys.signal(user));
    if (["submit", "listen", "echo", "confirm", "keyboard"].includes(action)) invalidate(keys.profile(user));
    return response;
  }, [client, mutateAsync, reset]);

  const readOpening = () => client.fetchQuery({
    queryKey: keys.opening,
    queryFn: ({ signal }) => readJson<Opening>("/api/hunt/memory", signal),
  });
  return { send, readOpening };
}
