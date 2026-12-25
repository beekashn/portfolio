import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSun, Moon, Snowflake, Sun, Wind, type LucideIcon } from "lucide-react";

type Gear = "shades" | "lamp" | "scarf" | "umbrella" | "cap";

type Conditions = { temperature: number; code: number; day: boolean; wind: number };

function report({ temperature, code, day, wind }: Conditions) {
  const describe = (condition: string, Icon: LucideIcon, gear: Gear | null, message: string) => ({
    temperature, condition, Icon, gear, line: `Pokhara, ${temperature}°C. ${message}`,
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

const PokharaWeather = createContext<ReturnType<typeof report> | null>(null);

export function usePokharaWeather() {
  return useContext(PokharaWeather);
}

export function PokharaWeatherProvider({ children, active }: { children: ReactNode; active: boolean }) {
  const [weather, setWeather] = useState<ReturnType<typeof report> | null>(null);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/pokhara", { signal: controller.signal });
        setWeather(response.ok ? report(await response.json()) : null);
      } catch {
        if (!controller.signal.aborted) setWeather(null);
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 900_000);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [active]);
  return <PokharaWeather value={weather}>{children}</PokharaWeather>;
}

export function PingGear({ gear }: { gear: Gear | null }) {
  const [ready, setReady] = useState<Gear | null>(null);
  useEffect(() => {
    if (!gear) {
      const timeout = window.setTimeout(() => setReady(null), 360);
      return () => window.clearTimeout(timeout);
    }
    let current = true;
    const sheet = new Image();
    sheet.src = `/images/ping/accessories/ping-${gear}.webp`;
    sheet.decode().then(
      () => { if (current) setReady(gear); },
      () => { if (current) setReady(null); },
    );
    return () => { current = false; };
  }, [gear]);

  if (!ready || (gear && ready !== gear)) return null;
  return (
    <span key={ready} className="ping-gear" data-gear={ready} data-removing={!gear || undefined}
      style={{ backgroundImage: `url("/images/ping/accessories/ping-${ready}.webp")` }} />
  );
}

