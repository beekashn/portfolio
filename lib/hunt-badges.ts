// The campaign unlocks in order, so existing solves earn the same badges as new ones.
export const badges = [
  { at: 1, name: "First Signal", goal: "Recover the first file" },
  { at: 3, name: "Ghost Listener", goal: "Pick out Ping’s voice" },
  { at: 4, name: "Navigator", goal: "Find the missing coordinate" },
  { at: 6, name: "Timekeeper", goal: "Repair the broken timeline" },
  { at: 7, name: "Radio Operator", goal: "Read the last transmission" },
  { at: 8, name: "Ping’s Hero", goal: "Bring Ping home" },
  { at: 8, name: "Golden Ping", goal: "Restore all eight memories to unlock the gold skin" },
];

export type Leaderboard = {
  page: number;
  pages: number;
  total: number;
  myRank: number | null;
  entries: { username: string; completed: number; xp: number; rank: number; mine: boolean }[];
};
