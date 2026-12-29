import { existsSync, readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import type { Kysely } from "kysely";
import type { Database } from "../types";

const week = 7 * 86400000;
type Draft = {
  startsAt: string | null;
  story: NonNullable<Database["events"]["story"]>;
  puzzles: (NonNullable<Database["event_weeks"]["puzzle"]> & { verifier: string })[];
};

export function readBeaconDraft() {
  const path = "../.private/ctf-beacon.json";
  if (!existsSync(path)) return;
  let data: Draft;
  try {
    data = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    throw new Error("Cannot read the private Beacon draft.");
  }
  const { startsAt, story, puzzles } = data ?? {};
  const text = (s: unknown) => typeof s === "string" && s.trim().length > 0;
  if (!Array.isArray(story?.signals) || story.signals.length !== 3 || !story.signals.every(text) ||
      !text(story.success) || !text(story.incomplete) || !Array.isArray(puzzles) || puzzles.length !== 4 ||
      !puzzles.every(p => [p?.title, p?.task, p?.evidence, p?.hint].every(text) &&
        typeof p.verifier === "string" && /^[a-f0-9]{64}$/.test(p.verifier))) {
    throw new Error("Expected four private Beacon puzzles, verifiers and closing stories.");
  }
  if (startsAt === null) return null;
  const start = Date.parse(startsAt);
  if (typeof startsAt !== "string" || !Number.isFinite(start) || !startsAt.endsWith("Z")) {
    throw new Error("Set the Beacon start to a UTC timestamp ending in Z or leave it null.");
  }
  const event = { id: 1, slug: "phewa-beacon", title: "The Beacon over Phewa", target: 20, story };
  const weeks = puzzles.map(({ title, task, evidence, hint }, i) => ({
    event_id: event.id, week_no: i + 1, opens_at: new Date(start + i * week), closes_at: new Date(start + (i + 1) * week),
    content_key: event.slug + "." + (i + 1), answer_key: "event." + event.slug + "." + (i + 1),
    puzzle: { title, task, evidence, hint },
  }));
  const answers = weeks.map((w, i) => ({ key: w.answer_key, verifier: Buffer.from(puzzles[i].verifier, "hex") }));
  return { event, weeks, answers };
}

export async function seed(db: Kysely<Database>) {
  const draft = readBeaconDraft();
  if (!draft) return;
  const { event, weeks, answers } = draft;
  await db.withSchema("ctf").transaction().execute(async tx => {
    await tx.insertInto("events").values(event).onConflict(oc => oc.column("id").doNothing()).execute();
    await tx.insertInto("answers").values(answers).onConflict(oc => oc.column("key").doNothing()).execute();
    await tx.insertInto("event_weeks").values(weeks)
      .onConflict(oc => oc.columns(["event_id", "week_no"]).doNothing()).execute();
    const saved = await tx.selectFrom("events").select(["id", "slug", "title", "target", "story"])
      .where("id", "=", event.id).executeTakeFirstOrThrow();
    const windows = await tx.selectFrom("event_weeks").selectAll()
      .where("event_id", "=", event.id).orderBy("week_no").execute();
    const stored = await tx.selectFrom("answers").select(["key", "verifier"])
      .where("key", "in", answers.map(a => a.key)).orderBy("key").execute();
    if (!isDeepStrictEqual(saved, event) || !isDeepStrictEqual(windows, weeks) || !isDeepStrictEqual(stored, answers)) {
      throw new Error("Beacon data differs from the existing event. No changes saved.");
    }
  });
}
