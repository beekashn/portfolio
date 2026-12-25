const fields = ["temperature_2m", "apparent_temperature", "relative_humidity_2m", "cloud_cover",
  "weather_code", "is_day", "wind_speed_10m", "visibility", "uv_index", "precipitation_probability"];
const forecast = "https://api.open-meteo.com/v1/forecast?latitude=28.2&longitude=83.9" +
  `&current=${fields.join(",")}&hourly=${fields.join(",")}` +
  "&daily=temperature_2m_min,temperature_2m_max&forecast_days=2&timezone=Asia%2FKathmandu&timeformat=unixtime";

function rounded(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? Math.round(value) : undefined;
}

function reading(time: number, values: Record<string, number>, daily: Record<string, number[]>) {
  const { temperature_2m, weather_code, is_day, wind_speed_10m } = values;
  if (![time, temperature_2m, weather_code, wind_speed_10m].every(Number.isFinite) ||
    (is_day !== 0 && is_day !== 1)) return null;
  const day = time >= daily?.time?.[1] ? 1 : 0;
  return {
    temperature: Math.round(temperature_2m), code: weather_code, day: !!is_day, wind: wind_speed_10m,
    time: time * 1000,
    feelsLike: rounded(values.apparent_temperature),
    humidity: rounded(values.relative_humidity_2m),
    clouds: rounded(values.cloud_cover),
    precipitation: rounded(values.precipitation_probability),
    visibility: Number.isFinite(values.visibility) ? Math.round(values.visibility / 100) / 10 : undefined,
    uv: rounded(values.uv_index),
    low: rounded(daily?.temperature_2m_min?.[day]),
    high: rounded(daily?.temperature_2m_max?.[day]),
  };
}

export async function GET() {
  try {
    const response = await fetch(forecast, { cache: "no-store", signal: AbortSignal.timeout(4500) });
    if (response.ok) {
      const { current, daily, hourly } = await response.json();
      const now = reading(current.time, current, daily);
      if (now && Math.abs(Date.now() - now.time) < 3_600_000) {
        const hours = [];
        if (Array.isArray(hourly?.time)) {
          for (const [i, time] of hourly.time.entries()) {
            if (time <= current.time) continue;
            const values = Object.fromEntries(fields.map(field => [field, hourly[field]?.[i]]));
            const hour = reading(time, values, daily);
            if (!hour) break;
            hours.push(hour);
            if (hours.length === 24) break;
          }
        }
        // Expire shared and browser copies at the next reading, even for a mid-quarter request.
        const ttl = Math.max(0, Math.floor((now.time + 900_000 - Date.now()) / 1000));
        return Response.json({ ...now, hours }, {
          headers: { "Cache-Control": `public, max-age=${ttl}, s-maxage=${ttl}, must-revalidate` },
        });
      }
    }
  } catch {
    // Ping still works when the weather service is offline.
  }
  return new Response(null, { status: 503 });
}
