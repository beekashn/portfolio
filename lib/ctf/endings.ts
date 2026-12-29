export const endings = [
  { id: "home", name: "Homecoming", finish: "Lakeside", color: "#57cfda", action: "Bring Ping home and keep Ghost on the lake relay." },
  { id: "sacrifice", name: "The Sacrifice", finish: "Ember", color: "#ff7850", action: "Give Ghost the recorder. Ping keeps his way home and you keep every reward." },
  { id: "merge", name: "The Merge", finish: "Prism", color: "#b99aff", action: "Let both voices share one memory." },
  { id: "unknown", name: "The Unknown", finish: "Phantom", color: "#94a5bf", action: "Leave the flight path to follow the sender." },
  { id: "twin", name: "True Ending", finish: "Twin Star", color: "#ffda82", action: "Restore two independent identities." },
] as const;

export type EndingId = typeof endings[number]["id"];
export const finishes = [...endings, { id: "beacon", finish: "Beacon", color: "#70e69a" }] as const;
export const finishName = (id: string) => finishes.find(e => e.id === id)?.finish ?? (id === "golden" ? "Golden" : "Classic");

export function ownedSkins(unlocks: Set<string>) {
  return ["classic", ...["golden", ...finishes.map(e => e.id)].filter(id => unlocks.has("skin." + id))];
}

export function requirements(id: EndingId, voice: string, route: string, echoes: number[], total: number) {
  const missing: string[] = [];
  if ((id === "home" || id === "sacrifice") && voice !== "apart") missing.push("voice apart");
  if (id === "merge" && voice !== "sync") missing.push("voice sync");
  if (id === "unknown" && route !== "trace") missing.push("route trace");
  const needed = id === "unknown" ? [6, 7] : id === "twin" ? Array.from({ length: total }, (_, i) => i + 1) : [];
  for (const n of needed) if (!echoes.includes(n)) missing.push("echo " + n);
  return missing;
}
