import { missions, type MissionKey } from "./catalogue";
import type { Briefing } from "../hunt-terminal";

type Chapter = { briefing: Briefing; memory: string; hints: string[]; reply: string };
type Investigation = {
  task: string;
  log: string;
  format: string;
  files?: Record<string, string>;
  memory: string;
  hints: [string, string, string];
  echo: string;
  details: string[];
};

export type Campaigns = {
  opening: { ping: string; output: string; packets: [string, string][]; instructions: string };
  vault: { greeting: string; letter: string[] };
  receiver: { log: string; task: string; hint: string };
  recordings: { file: string; stamp: string; text: string; damaged?: boolean }[];
  content: { [K in MissionKey]: K extends `lost-ping.${string}` ? Chapter : Investigation };
  finales: Record<string, string>;
};

function text(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function strings(value: unknown, count: number) {
  return Array.isArray(value) && value.length === count && value.every(text);
}

function stringMap(value: unknown) {
  return !!value && typeof value === "object" && !Array.isArray(value) &&
    Object.values(value).length > 0 && Object.values(value).every(text);
}

function valid({ opening, vault, receiver, recordings, content, finales }: Campaigns) {
  if (!text(opening.ping) || !text(opening.output) || !text(opening.instructions) ||
      !Array.isArray(opening.packets) || opening.packets.length !== 6 ||
      !opening.packets.every(pair => strings(pair, 2)) ||
      !text(vault.greeting) || !strings(vault.letter, 4) ||
      ![receiver.log, receiver.task, receiver.hint].every(text) ||
      !Array.isArray(recordings) || recordings.length !== 5 ||
      !recordings.every(r => [r.file, r.stamp, r.text].every(text) &&
        (r.damaged === undefined || typeof r.damaged === "boolean")) ||
      !stringMap(finales) || !["home", "sacrifice", "merge", "unknown", "twin"].every(key => text(finales[key])) ||
      Object.keys(content).length !== missions.length) return false;

  return missions.every(({ content_key, echo_answer_key }) => {
    const item = content[content_key];
    if (!text(item?.memory)) return false;
    if ("briefing" in item) {
      const { text: prompt, action, data, traces } = item.briefing;
      return !echo_answer_key && strings(item.hints, 1) && text(item.reply) &&
        text(prompt) && text(action) && (data === undefined || text(data)) &&
        (traces === undefined || stringMap(traces));
    }
    return !!echo_answer_key && strings(item.hints, 3) && strings(item.details, 3) &&
      [item.task, item.log, item.format, item.echo].every(text) &&
      (item.files === undefined || stringMap(item.files));
  });
}

export function parseContent(raw: string): Campaigns {
  try {
    const data = JSON.parse(raw);
    if (valid(data)) return data;
  } catch {
    // JSON parse errors can include excerpts of unreleased missions.
  }
  throw new Error("Invalid private CTF content.");
}
