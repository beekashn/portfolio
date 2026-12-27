export const cheatCode = "godmode";
export const konami = "↑↑↓↓←→←→ba";

type Preference = "muted" | "hidden" | "visited" | "welcomed" | `tip:${string}`;
const preferences: Partial<Record<Preference, boolean>> = {};

function storageFor(key: Preference) {
  return key === "welcomed" || key.startsWith("tip:") ? sessionStorage : localStorage;
}

export function pingPreference(key: Preference): boolean {
  if (preferences[key] === undefined) {
    try {
      preferences[key] = storageFor(key).getItem(`ping:${key}`) === "1";
    } catch {
      preferences[key] = false;
    }
  }
  return preferences[key];
}

export function savePingPreference(key: Preference, value: boolean) {
  if (preferences[key] === value) return;
  preferences[key] = value;
  try {
    storageFor(key).setItem(`ping:${key}`, value ? "1" : "0");
  } catch {
    // Keep the preference for this page when storage is unavailable.
  }
  window.dispatchEvent(new Event("ping:preferences"));
}

export function subscribeToPingPreferences(refresh: () => void) {
  window.addEventListener("ping:preferences", refresh);
  return () => window.removeEventListener("ping:preferences", refresh);
}

export function notifyPing(...[action, detail]: ["home" | "skills" | "projects" | "journey" | "rewards", string] | ["contact" | "email-copied" | "arcade"]) {
  window.dispatchEvent(new CustomEvent(`ping:${action}`, { detail }));
}
