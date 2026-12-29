import { finishes } from "./ctf/endings";

const base = ["wave", "guide", "guide@2x", "entry", "reactions"] as const;
const gear = ["parachute", "cap", "lamp", "scarf", "shades", "umbrella"] as const;
export const pingSheets = [...base, ...gear];
export type PingSheet = typeof pingSheets[number];

export function pingSheet(name: PingSheet, skin = "classic") {
  if (finishes.some(e => e.id === skin)) return `/golden-ping/${skin}-${name}.webp`;
  if (skin === "golden") return `/golden-ping/${name}.webp`;
  const folder = gear.some(item => item === name) ? "accessories/" : "";
  return `/images/ping/${folder}ping-${name}.webp`;
}
