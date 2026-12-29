import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { keys, readJson } from "@/lib/queries/keys";
import { PingFinish } from "./hunt-trace";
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
  const quarter = 15 * 60_000;
  const weather = useQuery({
    queryKey: keys.weather,
    enabled: active,
    queryFn: ({ signal }) => readJson<Parameters<typeof report>[0]>("/api/pokhara", signal),
    select: report,
    staleTime: quarter,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    refetchInterval: ({ state }) => {
      const now = Date.now();
      const boundary = now - now % quarter;
      const remaining = boundary + quarter - now;
      // Allow a late model reading to catch up after the quarter-hour.
      return state.data?.time && state.data.time < boundary ? Math.min(60_000, remaining) : remaining;
    },
  });
  return <PokharaWeather value={weather.isError ? null : weather.data ?? null}>{children}</PokharaWeather>;
}

export function PingGear({ gear }: { gear: Gear | null }) {
  const skin = useContext(PingFinish);
  const [ready, setReady] = useState<Gear | null>(null);
  useEffect(() => {
    if (!gear) {
      const timeout = window.setTimeout(() => setReady(null), 360);
      return () => window.clearTimeout(timeout);
    }
    let current = true;
    const sheet = new Image();
    sheet.src = pingSheet(gear, skin);
    sheet.decode().then(
      () => { if (current) setReady(gear); },
      () => { if (current) setReady(null); },
    );
    return () => { current = false; };
  }, [gear, skin]);

  if (!ready || (gear && ready !== gear)) return null;
  return (
    <span key={ready} className="ping-gear" data-gear={ready} data-removing={!gear || undefined}
      style={{ backgroundImage: `url("${pingSheet(ready, skin)}")` }} />
  );
}
