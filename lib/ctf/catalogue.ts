export const seasons = [
  {
    id: 1, slug: "lost-ping", title: "Lost Ping", position: 1,
    requires_season_id: null, entry_answer_key: null,
  },
  {
    id: 2, slug: "ghost-signal", title: "Ghost Signal", position: 2,
    requires_season_id: 1, entry_answer_key: "ghost-signal.entry",
  },
] as const;

type Difficulty = "Easy" | "Medium" | "Hard" | "Extreme" | "Final";

function mission<S extends typeof seasons[number], N extends string>(
  season: S, number: N, title: string, difficulty: Difficulty, xp: number,
) {
  const key = `${season.slug}.${number}` as const;
  return {
    season_id: season.id, mission_no: Number(number), content_key: key,
    title, difficulty, xp, answer_key: key,
    echo_answer_key: season.slug === "ghost-signal" ? `ghost-signal.echo.${number}` : null,
  };
}

const [lostPing, ghostSignal] = seasons;
export const missions = [
  mission(lostPing, "01", "The Forgotten File", "Easy", 50),
  mission(lostPing, "02", "The Hidden Message", "Easy", 75),
  mission(lostPing, "03", "Ghost in the Console", "Easy", 100),
  mission(lostPing, "04", "The Missing Coordinate", "Medium", 150),
  mission(lostPing, "05", "Project Blackout", "Medium", 200),
  mission(lostPing, "06", "The Broken Timeline", "Hard", 250),
  mission(lostPing, "07", "The Last Transmission", "Hard", 300),
  mission(lostPing, "08", "Recover Ping", "Final", 500),
  mission(ghostSignal, "01", "Dead Letter", "Easy", 250),
  mission(ghostSignal, "02", "The Missing Pixel", "Easy", 250),
  mission(ghostSignal, "03", "Broken Build", "Medium", 250),
  mission(ghostSignal, "04", "Race Against Time", "Medium", 250),
  mission(ghostSignal, "05", "Memory Leak", "Hard", 250),
  mission(ghostSignal, "06", "Lost in Git", "Hard", 250),
  mission(ghostSignal, "07", "The Black Box", "Extreme", 250),
  mission(ghostSignal, "08", "The Paradox", "Extreme", 250),
];

export type MissionKey = typeof missions[number]["content_key"];
