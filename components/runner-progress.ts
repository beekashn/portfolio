export const skins = [
  { name: "Classic", cost: 0, shell: "#e5eff8", scarf: "#ff753c", eyes: "#73ffff" },
  { name: "Golden", cost: 50, shell: "#ffc746", scarf: "#ef385e", eyes: "#ffef99" },
  { name: "Ninja", cost: 100, shell: "#4a5373", scarf: "#e73144", eyes: "#ff8680" },
  { name: "Cyberpunk", cost: 175, shell: "#b977ff", scarf: "#00ebce", eyes: "#f69aff" },
  { name: "Frost", cost: 250, shell: "#78dbff", scarf: "#e8ffff", eyes: "#80ccff" },
  { name: "Shadow", cost: 350, shell: "#3e305e", scarf: "#a88aff", eyes: "#e9adff" },
  { name: "Overlord", cost: 500, shell: "#54405c", scarf: "#ff6324", eyes: "#ff463a" },
];

export const speedTarget = 105;
export const achievements = {
  Untouchable: "Clear a level without losing a heart",
  "Packet Hunter": "Collect 100 packets across runs",
  "Close Call": "Beat the Overlord with one heart",
  "Speed Demon": "Finish the campaign in under 1:45",
  "Against All Odds": "Defeat the Overlord without Blast",
  Flawless: "Finish the campaign without losing a heart",
  "Cheater Detected": "Activate immunity",
};
export type Achievement = keyof typeof achievements;
export type Profile = {
  packets: number;
  skin: number;
  badges: Achievement[];
  endless: boolean;
  distance: number;
};

const key = "ping:runner-progress";
export function readProfile(): Profile {
  const profile: Profile = { packets: 0, skin: 0, badges: [], endless: false, distance: 0 };
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!data) return profile;
    if (Number.isSafeInteger(data.packets) && data.packets >= 0) profile.packets = data.packets;
    if (Number.isSafeInteger(data.distance) && data.distance >= 0) profile.distance = data.distance;
    if (Number.isInteger(data.skin) && skins[data.skin]?.cost <= profile.packets) profile.skin = data.skin;
    if (Array.isArray(data.badges)) profile.badges = (Object.keys(achievements) as Achievement[]).filter(name => data.badges.includes(name));
    profile.endless = data.endless === true;
  } catch {
    // A fresh profile also works when browser storage is unavailable.
  }
  return profile;
}

export function saveProfile(profile: Profile) {
  try {
    localStorage.setItem(key, JSON.stringify(profile));
  } catch {
    // Keep the in-memory rewards until the arcade closes.
  }
}

export function runTime(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

export type Summary = {
  points: number;
  packets: number;
  streak: number;
  dodges: number;
  seconds: number;
  rewards: string[];
};

if (process.env.NODE_ENV === "development") {
  console.assert(runTime(speedTarget) === "1:45" && skins.every((skin, i) => !i || skin.cost > skins[i - 1].cost),
    "The sprint goal and skin milestones should match the collection.");
}
