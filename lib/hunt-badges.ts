// Only progress milestones can be inferred from public leaderboard entries.
export const badges = [
  { key: "first-signal", at: 1, name: "First Signal", goal: "Recover the first file" },
  { key: "ghost-listener", at: 3, name: "Ghost Listener", goal: "Pick out Ping’s voice" },
  { key: "navigator", at: 4, name: "Navigator", goal: "Find the missing coordinate" },
  { key: "timekeeper", at: 6, name: "Timekeeper", goal: "Repair the broken timeline" },
  { key: "radio-operator", at: 7, name: "Radio Operator", goal: "Read the last transmission" },
  { key: "hero", at: 8, name: "Ping’s Hero", goal: "Bring Ping home" },
  { key: "golden", at: 8, name: "Golden Ping", goal: "Restore all eight memories to unlock the gold skin" },
];

export const signalBadges = [
  { key: "investigator", at: 1, name: "Investigator", goal: "Solve the first Ghost Signal mission" },
  { key: "halfway", at: 4, name: "On the Trail", goal: "Solve four Ghost Signal missions" },
  { key: "architect", at: 8, name: "Signal Architect", goal: "Complete Ghost Signal" },
];

export const challenges = [
  { key: "keyboard", name: "Keyboard Warrior", goal: "Complete a replay using only the keyboard · self-reported" },
  { key: "night-owl", name: "Night Owl", goal: "Recover a memory before 5 AM in Pokhara" },
  { key: "big-brain", name: "Big Brain", goal: "Finish a season without hints" },
  { key: "speedrunner", name: "Speedrunner", goal: "Finish a season within 30 minutes" },
];
export const signalChallenges = [
  { key: "completionist", name: "The 100% Club", goal: "Finish both seasons, recover all eight echoes and collect all five endings" },
  { key: "whisperer", name: "Ghost Whisperer", goal: "Connect the receiver" },
  { key: "echoes", name: "Echo Collector", goal: "Recover all eight echoes" },
];

export const achievements = [...badges, ...challenges, ...signalBadges, ...signalChallenges];

export type PlayerProfile = {
  username: string;
  earned: string[];
  seasons: {
    id: number; name: string; listed: boolean; completed: number;
    total: number; xp: number; completedAt: string | null;
  }[];
};

export type Leaderboard = {
  page: number;
  pages: number;
  total: number;
  myRank: number | null;
  entries: { username: string; completed: number; xp: number; rank: number; mine: boolean }[];
};
