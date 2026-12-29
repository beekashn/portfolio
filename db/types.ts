import type { Generated } from "kysely";
import type { Campaigns } from "../lib/ctf/content";

type PlayerSeason = { player_id: string; season_id: number };
type MissionKey = { season_id: number; mission_no: number };
type WeekKey = { event_id: number; week_no: number };

export interface Database {
  players: {
    id: string;
    username: string;
    avatar_url: string | null;
    equipped_skin: Generated<string>;
    event_listed: Generated<boolean>;
    created_at: Generated<Date>;
  };
  answers: {
    key: string;
    verifier: Buffer;
    updated_at: Generated<Date>;
  };
  season_content: {
    season_id: number;
    payload: Pick<Campaigns, "opening" | "vault"> | Pick<Campaigns, "receiver" | "recordings" | "finales">;
  };
  mission_content: {
    content_key: string;
    payload: Campaigns["content"][keyof Campaigns["content"]];
  };
  seasons: {
    id: number;
    slug: string;
    title: string;
    position: number;
    requires_season_id: number | null;
    entry_answer_key: string | null;
    published_at: Date | null;
  };
  missions: MissionKey & {
    content_key: string;
    title: string;
    difficulty: string;
    xp: number;
    answer_key: string;
    echo_answer_key: string | null;
  };
  runs: PlayerSeason & {
    id: Generated<string>;
    is_replay: Generated<boolean>;
    started_at: Generated<Date>;
    completed_at: Date | null;
    archived_at: Date | null;
  };
  attempts: {
    request_id: string;
    player_id: string;
    run_id: string | null;
    answer_key: string;
    kind: "mission" | "entry" | "echo" | "event" | "practice";
    correct: boolean;
    submitted_at: Generated<Date>;
  };
  solves: MissionKey & {
    run_id: string;
    request_id: string;
    solved_at: Generated<Date>;
  };
  hints: MissionKey & {
    run_id: string;
    depth: 1 | 2 | 3;
    first_requested_at: Generated<Date>;
    last_requested_at: Generated<Date>;
  };
  season_listings: PlayerSeason & {
    joined_at: Generated<Date>;
  };
  player_choices: PlayerSeason & {
    choice_key: string;
    value: string;
    updated_at: Generated<Date>;
  };
  player_unlocks: {
    player_id: string;
    unlock_key: string;
    unlocked_at: Generated<Date>;
  };
  player_endings: PlayerSeason & {
    ending_key: string;
    unlocked_at: Generated<Date>;
  };
  achievements: {
    key: string;
    title: string;
    description: string;
    icon_key: string;
  };
  player_achievements: {
    player_id: string;
    achievement_key: string;
    earned_at: Generated<Date>;
  };
  events: {
    id: number;
    slug: string;
    title: string;
    target: number;
    story: { signals: string[]; success: string; incomplete: string } | null;
    paused: Generated<boolean>;
    unlocked_at: Date | null;
  };
  event_weeks: WeekKey & {
    puzzle: { title: string; task: string; evidence: string; hint: string } | null;
    opens_at: Date;
    closes_at: Date;
    content_key: string;
    answer_key: string;
  };
  event_contributions: WeekKey & {
    player_id: string;
    request_id: string;
    credited_at: Generated<Date>;
  };
}
