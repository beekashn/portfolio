import "server-only";
import { createHash } from "node:crypto";
import { sql, type Transaction } from "kysely";
import type { Database } from "../../db/types";

export type GameTransaction = Transaction<Omit<Database, "answers">>;
export type Submission = { requestId: string; answer: string };
type Target = {
  kind: "mission" | "entry" | "echo" | "event" | "practice";
  playerId: string;
  runId: string | null;
  key: string;
  active: boolean;
  format?: string;
};

const formats: Record<string, RegExp> = {
  XXXX: /^[a-z]{4}$/,
  NNNNNN: /^\d{6}$/,
  package: /^[a-z]+$/,
  HHMMSS: /^\d{6}$/,
  allocation_pulses: /^[a-z]\d_\d{3}$/,
  revision_band: /^[a-z]\d_[a-z]+$/,
  relay_HHMMSS_packet: /^[a-z]+_\d{6}_[a-z]\d{2}$/,
  station_packet_write: /^[a-z]+_[a-z]\d{2}_w\d{2}$/,
};

export function isGameId(value: unknown): value is string {
  return typeof value === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(value);
}

function normalize(input: string, target: Target) {
  if (typeof input !== "string" || input.length > 128) return null;
  const answer = input.trim();
  if (target.kind === "echo") return /^[a-z0-9_-]+$/i.test(answer) ? answer.toLowerCase() : null;
  const value = /^BIKASH\{([a-z0-9_-]{1,120})\}$/i.exec(answer)?.[1].toLowerCase();
  if (!value) return null;
  if (target.kind === "event" || target.kind === "practice") return value;
  if (target.kind === "entry") return /^[1-8]{8}$/.test(value) && new Set(value).size === 8 ? value : null;
  // Lost Ping's original verifiers cover the complete, case-sensitive flag.
  if (!target.format) return answer.startsWith("BIKASH{") ? answer : null;
  return formats[target.format]?.test(value) ? value : null;
}

// The caller holds the player lock until the attempt and its effects commit together.
export async function recordAttempt(tx: GameTransaction, submission: Submission, target: Target) {
  const { requestId, answer } = submission;
  const { playerId, runId, kind, key } = target;
  if (!isGameId(requestId)) return { status: "invalid" } as const;
  const prior = await tx.selectFrom("attempts").select(["correct", "kind", "run_id", "answer_key"])
    .where("player_id", "=", playerId).where("request_id", "=", requestId).executeTakeFirst();
  if (prior) {
    if (prior.kind !== kind || prior.run_id !== runId || prior.answer_key !== key) {
      return { status: "stale" } as const;
    }
    return { status: prior.correct ? "correct" : "incorrect", duplicate: true } as const;
  }
  if (!target.active) return { status: "stale" } as const;
  const value = normalize(answer, target);
  if (!value) return { status: "invalid" } as const;

  const recent = await tx.selectFrom("attempts").select("request_id")
    .where("player_id", "=", playerId).where("kind", "in", kind === "event" || kind === "practice"
      ? ["event", "practice"] : ["mission", "echo", "entry"])
    .where("submitted_at", ">", sql<Date>`clock_timestamp() - interval '1 minute'`)
    .limit(5).execute();
  if (recent.length === 5) return { status: "limited" } as const;

  const digest = createHash("sha256").update(value).digest();
  const { correct } = await tx.selectNoFrom(
    sql<boolean | null>`ctf.verify_answer(${key}, ${digest})`.as("correct"),
  ).executeTakeFirstOrThrow();
  if (correct === null) throw new Error("Missing mission verifier");

  const inserted = await tx.insertInto("attempts").values({
    request_id: requestId, player_id: playerId, run_id: runId, answer_key: key, kind, correct,
    submitted_at: sql<Date>`clock_timestamp()`,
  }).onConflict(oc => oc.column("request_id").doNothing()).returning("request_id").executeTakeFirst();
  if (!inserted) return { status: "stale" } as const;
  return { status: correct ? "correct" : "incorrect", duplicate: false } as const;
}
