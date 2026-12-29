import "server-only";
import { sql } from "kysely";
import { cache } from "react";
import { db } from "../db/client";
import { missions, seasons } from "./ctf/catalogue";
import type { Campaigns } from "./ctf/content";

const lostPing = seasons[0];
const expected = missions.filter(m => m.season_id === lostPing.id);

// Keep the guest request separate from the locked mission content.
export async function loadSeasonContent<K extends "opening" | "vault">(key: K) {
  try {
    const row = await db.selectFrom("season_content as c")
      .innerJoin("seasons as s", "s.id", "c.season_id")
      .select(sql<Campaigns[K]>`c.payload -> ${key}::text`.as("section"))
      .where("s.id", "=", lostPing.id)
      .where("s.published_at", "<=", sql<Date>`now()`)
      .executeTakeFirst();
    return row?.section ?? null;
  } catch {
    console.error("Could not load season content.");
    return null;
  }
}

export const loadStory = cache(async () => {
  try {
    const rows = await db.selectFrom("missions as m")
      .innerJoin("seasons as s", "s.id", "m.season_id")
      .innerJoin("mission_content as c", "c.content_key", "m.content_key")
      .select(["m.mission_no", "c.payload"])
      .where("s.id", "=", lostPing.id)
      .where("s.published_at", "<=", sql<Date>`now()`)
      .execute();
    const chapters: Record<number, Campaigns["content"]["lost-ping.01"]> = {};
    for (const { mission_no, payload } of rows) {
      if ("briefing" in payload) chapters[mission_no] = payload;
    }
    if (expected.some(m => !chapters[m.mission_no])) return null;
    return chapters;
  } catch {
    console.error("Could not load mission content.");
    return null;
  }
});
