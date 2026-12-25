import { getMoonIllumination, getMoonPosition, getMoonTimes, getPosition, getTimes } from "suncalc";

const location = [28.2, 83.9] as const;
const offset = 345; // Nepal Standard Time, minutes east of UTC
const minute = 60_000;
const phases = [
  ["New moon", "Where did the moon go?"],
  ["Waxing crescent", "Just a sliver. Charging up!"],
  ["First quarter", "Half charged. Just like me!"],
  ["Waxing gibbous", "Almost at full power!"],
  ["Full moon", "Full moon! Maximum lunar power!"],
  ["Waning gibbous", "Still plenty of moonlight!"],
  ["Last quarter", "Half a moon left. Make it count!"],
  ["Waning crescent", "Saving the last bit of moonlight!"],
] as const;
const clock = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", hour: "numeric", minute: "2-digit", hour12: true });
export const skyTime = (date?: Date | null) => date ? clock.format(date) : "—";
const unit = (value: number) => Math.min(1, Math.max(0, value));

export function pokharaMidnight(time: number) {
  return (Math.floor((time / minute + offset) / 1440) * 1440 - offset) * minute;
}

// Rise, set and transit searches only need to run once per local date, even while scrubbing.
export function skyDay(midnight: number) {
  const date = new Date(midnight);
  const times = getTimes(date, ...location, 0, offset);
  const lunar = getMoonTimes(date, ...location, offset);
  // Both crossings occur every day at Pokhara's latitude.
  const sunrise = times.sunrise!.getTime();
  const sunset = times.sunset!.getTime();
  return { midnight, times, lunar, sunrise, sunset };
}

export function skyAt(day: ReturnType<typeof skyDay>, time: number, manual?: string) {
  const { midnight, times, lunar, sunrise, sunset } = day;
  const date = new Date(time);
  const sun = getPosition(date, ...location);
  const position = getMoonPosition(date, ...location);
  const { fraction, phase, angle } = getMoonIllumination(date);
  const [name, line] = phases[Math.round(phase * 8) % 8];
  const moon = { ...position, name, line, fraction, rotation: position.parallacticAngle - angle - 90 };
  const naturalNight = time < sunrise || time >= sunset;
  const night = manual ? manual === "dark" : naturalNight;
  const override = night !== naturalNight;
  const morning = time < times.solarNoon.getTime();
  const altitude = override ? (night ? -18 : 48) : sun.altitude;
  const golden = !night && time >= times.goldenHour!.getTime();
  const warm = night ? 0 : unit((12 - altitude) / 10);
  const twilight = night ? unit((altitude + 14) / 13) : 0;
  const blue = night ? unit(1 - Math.abs(altitude + 6) / 6) : 0;
  // A local day can start with a moonset, or contain only one crossing.
  const rise = lunar.rise?.getTime(), set = lunar.set?.getTime();
  const moonUp = rise !== undefined && set !== undefined
    ? rise < set ? time >= rise && time < set : time >= rise || time < set
    : rise !== undefined ? time >= rise : set !== undefined ? time < set : position.altitude > 0;
  const daylightMoon = !night && !override && moonUp && fraction > .02;
  const moonlight = fraction * unit(position.altitude / 12);
  const stars = unit((-altitude - 4) / 12) * (1 - .6 * moonlight);
  const noon = Math.abs(time - times.solarNoon.getTime()) < 15 * minute;
  const untilSunset = Math.ceil((sunset - time) / minute);
  const period = override ? (night ? "Manual night" : "Manual day")
    : night ? blue > .6 ? "Blue hour" : twilight ? morning ? "Dawn" : "Dusk" : "Night"
    : noon ? "Solar noon" : golden || time < times.goldenHourEnd!.getTime() ? "Golden hour" : "Daylight";
  const moment = override ? null
    : night ? twilight > .45 ? "lamp" : name === "New moon" ? "telescope" : name === "Full moon" && moonUp ? "howl" : null
    : time - sunrise < 12 * minute ? "coffee"
    : untilSunset <= 15 ? "sunset"
    : period === "Golden hour" ? "camera"
    : noon ? "shades" : daylightMoon ? "both" : null;
  const lines = {
    lamp: "Lamp on. I’ll light the way!",
    telescope: "New moon! Perfect for stargazing.",
    howl: "Awoooo! Hello, full moon!",
    coffee: "Sun’s up! Coffee for my circuits.",
    sunset: `Sunset in ${untilSunset} min. Don’t miss it!`,
    camera: "Hold still, Machhapuchhre. Click!",
    shades: "High noon. Shades on!",
    both: "Wait… why are both of you here?",
  };
  const light = night ? moon : sun;
  const shadowLength = 1 - unit(override ? .7 : light.altitude / 85);
  const shadowX = Math.sin(light.azimuth * Math.PI / 180) * shadowLength;
  if (process.env.NODE_ENV === "development" && (time < midnight || time >= midnight + 1440 * minute ||
    !(stars >= 0 && stars <= 1 && Number.isFinite(moon.rotation) && moon.fraction >= 0 && moon.fraction <= 1))) {
    throw new Error("Invalid Pokhara sky");
  }
  return {
    date, times, lunar, sun, moon, naturalNight, night, morning, override, moonUp, daylightMoon,
    period, moment, line: moment && lines[moment], warm, twilight, blue, stars, moonlight,
    shadowLength, shadowX, untilSunset, minutes: Math.floor((time - midnight) / minute),
    daylight: Math.round((sunset - sunrise) / minute),
  };
}

export type Sky = ReturnType<typeof skyAt>;
