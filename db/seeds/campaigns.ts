import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import type { Kysely } from "kysely";
import { missions, seasons } from "../../lib/ctf/catalogue";
import { parseContent } from "../../lib/ctf/content";
import { achievements } from "../../lib/hunt-badges";
import type { Database } from "../types";

function readAnswers() {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync("../.private/ctf-verifiers.json", "utf8"));
  } catch {
    throw new Error("Cannot read ../.private/ctf-verifiers.json.");
  }
  const keys = [
    ...seasons.map(s => s.entry_answer_key),
    ...missions.flatMap(m => [m.answer_key, m.echo_answer_key]),
  ].filter((key): key is string => key !== null);
  if (!data || typeof data !== "object" || Array.isArray(data) ||
      Object.keys(data).length !== keys.length || new Set(keys).size !== keys.length) {
    throw new Error("Expected one private verifier per mission, echo and entry puzzle.");
  }
  return keys.map(key => {
    const hex = (data as Record<string, unknown>)[key];
    if (typeof hex !== "string" || !/^[a-f0-9]{64}$/i.test(hex)) {
      throw new Error(`Missing or invalid verifier for ${key}.`);
    }
    return { key, verifier: Buffer.from(hex, "hex") };
  });
}

export function readCampaigns() {
  const { content, opening, vault, receiver, recordings, finales } = parseContent(
    readFileSync("../.private/ctf-content.json", "utf8"),
  );
  const seasonContent = [
    { season_id: seasons[0].id, payload: { opening, vault } },
    { season_id: seasons[1].id, payload: { receiver, recordings, finales } },
  ];
  const missionContent = missions.map(({ content_key }) => ({ content_key, payload: content[content_key] }));
  return { seasonContent, missionContent, answers: readAnswers() };
}

export async function seed(db: Kysely<Database>) {
  const { seasonContent, missionContent, answers } = readCampaigns();
  const ids = seasons.map(s => s.id);
  await db.withSchema("ctf").transaction().execute(async tx => {
    await tx.insertInto("achievements").values(achievements.map(({ key, name, goal }) => ({
      key, title: name, description: goal, icon_key: key,
    }))).onConflict(oc => oc.column("key").doNothing()).execute();
    // Re-running the seed must never rotate answers or change an existing run's scoring.
    await tx.insertInto("answers").values(answers)
      .onConflict(oc => oc.column("key").doNothing()).execute();
    const saved = await tx.selectFrom("answers").select(["key", "verifier"])
      .where("key", "in", answers.map(a => a.key)).execute();
    const verifiers = new Map(saved.map(a => [a.key, a.verifier]));
    for (const { key, verifier } of answers) {
      if (!verifiers.get(key)?.equals(verifier)) throw new Error(`Verifier conflict for ${key}.`);
    }

    await tx.insertInto("seasons").values(seasons)
      .onConflict(oc => oc.column("id").doNothing()).execute();
    const existing = await tx.selectFrom("seasons")
      .select(["id", "slug", "title", "position", "requires_season_id", "entry_answer_key"])
      .where("id", "in", ids).orderBy("position").execute();
    if (!isDeepStrictEqual(existing, seasons)) throw new Error("Season catalogue conflict.");

    await tx.insertInto("missions").values(missions)
      .onConflict(oc => oc.columns(["season_id", "mission_no"]).doNothing()).execute();
    const records = await tx.selectFrom("missions").selectAll()
      .where("season_id", "in", ids).orderBy("season_id").orderBy("mission_no").execute();
    if (!isDeepStrictEqual(records, missions)) throw new Error("Mission catalogue conflict.");

    // Replaying an older seed must not overwrite content edited in PostgreSQL.
    await tx.insertInto("season_content").values(seasonContent)
      .onConflict(oc => oc.column("season_id").doNothing()).execute();
    await tx.insertInto("mission_content").values(missionContent)
      .onConflict(oc => oc.column("content_key").doNothing()).execute();
    const storedSeasons = await tx.selectFrom("season_content").selectAll()
      .where("season_id", "in", ids).orderBy("season_id").execute();
    const storedMissions = await tx.selectFrom("mission_content").selectAll()
      .where("content_key", "in", missions.map(m => m.content_key)).execute();
    const byKey = new Map(storedMissions.map(m => [m.content_key, m.payload]));
    if (!isDeepStrictEqual(storedSeasons, seasonContent) ||
        missionContent.some(m => !isDeepStrictEqual(byKey.get(m.content_key), m.payload))) {
      throw new Error("Private content differs from the database. Existing content was preserved.");
    }
  });
}
