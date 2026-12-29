import { existsSync, readFileSync } from "node:fs";
import { X509Certificate } from "node:crypto";
import { databaseUrl } from "./dialect";
import { readCampaigns } from "./seeds/campaigns";
import { readBeaconDraft } from "./seeds/beacon";

// Local provisioning check only. Never initialize the database or print secrets.
if (existsSync(".env")) process.loadEnvFile(".env");

function check(label: string, inspect: () => string) {
  try {
    console.log("OK", label, "·", inspect());
  } catch {
    console.error("Check", label);
    process.exitCode = 1;
  }
}

check("ctf-content.json and ctf-verifiers.json", () => {
  const { seasonContent, missionContent, answers } = readCampaigns();
  return `${seasonContent.length} seasons, ${missionContent.length} missions, ${answers.length} verifiers`;
});
check("ctf-beacon.json", () => {
  const draft = readBeaconDraft();
  if (draft === undefined) return "optional file absent";
  return draft ? "scheduled for " + draft.weeks[0].opens_at.toISOString() : "unscheduled draft";
});
check("db/supabase-ca.crt", () => {
  const ca = new X509Certificate(readFileSync("db/supabase-ca.crt"));
  if (!ca.ca || Date.parse(ca.validFrom) > Date.now() || Date.parse(ca.validTo) <= Date.now()) {
    throw new Error();
  }
  return "CA certificate in date";
});
for (const key of ["NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]) {
  check(key, () => {
    const value = process.env[key]?.trim();
    if (!value || (key.endsWith("_URL") && !URL.canParse(value))) throw new Error();
    return "configured";
  });
}
check("DATABASE_URL", () => {
  databaseUrl("DATABASE_URL");
  return "migration URL parsed";
});
check("APP_DATABASE_URL (use a separate runtime login)", () => {
  const runtime = databaseUrl("APP_DATABASE_URL");
  const login = (url: URL) => decodeURIComponent(url.username).split(".")[0];
  const role = login(runtime);
  if (!role || role === "postgres" || role === login(databaseUrl("DATABASE_URL"))) throw new Error();
  return "distinct login configured";
});
console.log("Offline only. Database permissions, migrations and publication still need verification.");
