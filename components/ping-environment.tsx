import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { GoldenPing } from "./hunt-trace";
import { pingSheet } from "@/lib/ping-sheets";
import { Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSun, Moon, Snowflake, Sun, Wind, type LucideIcon } from "lucide-react";

type Gear = "shades" | "lamp" | "scarf" | "umbrella" | "cap";

type Conditions = {
  temperature: number; code: number; day: boolean; wind: number;
  time?: number; feelsLike?: number; humidity?: number; clouds?: number; low?: number; high?: number;
  visibility?: number; uv?: number; precipitation?: number;
};

export function report({ temperature, code, day, wind, ...details }: Conditions & { hours?: (Conditions & { time: number })[] }) {
  const describe = (condition: string, Icon: LucideIcon, gear: Gear | null, message: string) => ({
    ...details, temperature, day, wind, condition, Icon, gear, line: `Pokhara, ${temperature}°C. ${message}`,
  });
  if (code >= 95) return describe("Thunderstorms", CloudLightning, "umbrella", "Thunder! Unplug my charger.");
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return describe("Snow", Snowflake, "scarf", "Snow! Scarf time.");
  if (code >= 51) return describe("Rain", CloudRain, "umbrella", "Rain! Mind my circuits.");
  if (code === 45 || code === 48) return describe("Fog", CloudFog, "lamp", "Fog lights on!");
  if (wind >= 25) return describe("Windy", Wind, "scarf", "Windy! Hold my scarf.");
  if (code === 3) return describe("Overcast", Cloud, null, "Clouds over the hills.");
  if (code === 2) return describe("Partly cloudy", day ? CloudSun : CloudMoon, null, "Clouds over the hills.");
  if (!day) return describe("Clear", Moon, "lamp", "Night shift. Lamp on!");
  return describe("Sunny", Sun, "shades", "Sunglasses weather!");
}

if (process.env.NODE_ENV === "development") {
  const night = { temperature: 15, code: 0, day: false, wind: 0 };
  console.assert(report(night).gear === "lamp" && report({ ...night, code: 61 }).gear === "umbrella",
    "Rain takes priority over night gear.");
}

type Weather = ReturnType<typeof report>;
const PokharaWeather = createContext<Weather | null>(null);
export function usePokharaWeather() {
  return useContext(PokharaWeather);
}

export function PokharaWeatherProvider({ children, active }: { children: ReactNode; active: boolean }) {
  const [weather, setWeather] = useState<Weather | null>(null);
  useEffect(() => {
    if (!active) return;
    let request: AbortController | undefined;
    let timer: number | undefined;
    async function refresh() {
      window.clearTimeout(timer);
      request?.abort();
      if (document.hidden) return;
      request = new AbortController();
      const { signal } = request;
      const quarter = 15 * 60_000;
      const now = Date.now();
      const boundary = now - now % quarter;
      timer = window.setTimeout(refresh, boundary + quarter - now);
      try {
        const response = await fetch("/api/pokhara", { signal });
        if (!response.ok) throw new Error("Weather unavailable");
        const data = await response.json();
        if (signal.aborted) return;
        setWeather(report(data));
        // A new model reading can arrive shortly after the quarter-hour.
        if (data.time < boundary && Date.now() + 60_000 < boundary + quarter) {
          window.clearTimeout(timer);
          timer = window.setTimeout(refresh, 60_000);
        }
      } catch {
        if (!signal.aborted) setWeather(null);
      }
    }
    void refresh();
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      request?.abort();
      window.clearTimeout(timer);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [active]);
  return <PokharaWeather value={weather}>{children}</PokharaWeather>;
}

export function PingGear({ gear }: { gear: Gear | null }) {
  const golden = useContext(GoldenPing);
  const [ready, setReady] = useState<Gear | null>(null);
  useEffect(() => {
    if (!gear) {
      const timeout = window.setTimeout(() => setReady(null), 360);
      return () => window.clearTimeout(timeout);
    }
    let current = true;
    const sheet = new Image();
    sheet.src = pingSheet(gear, golden);
    sheet.decode().then(
      () => { if (current) setReady(gear); },
      () => { if (current) setReady(null); },
    );
    return () => { current = false; };
  }, [gear, golden]);

  if (!ready || (gear && ready !== gear)) return null;
  return (
    <span key={ready} className="ping-gear" data-gear={ready} data-removing={!gear || undefined}
      style={{ backgroundImage: `url("${pingSheet(ready, golden)}")` }} />
  );
}

