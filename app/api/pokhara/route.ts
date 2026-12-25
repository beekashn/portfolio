const forecast = "https://api.open-meteo.com/v1/forecast?latitude=28.2&longitude=83.9&current=temperature_2m,weather_code,is_day,wind_speed_10m&timeformat=unixtime";

export async function GET() {
  try {
    const response = await fetch(forecast, { next: { revalidate: 900 }, signal: AbortSignal.timeout(4500) });
    if (response.ok) {
      const { current } = await response.json();
      const { temperature_2m, weather_code, is_day, wind_speed_10m, time } = current;
      if ([temperature_2m, weather_code, wind_speed_10m, time].every(Number.isFinite)
        && (is_day === 0 || is_day === 1) && Math.abs(Date.now() / 1000 - time) < 3600) {
        return Response.json({
          temperature: Math.round(temperature_2m), code: weather_code, day: !!is_day, wind: wind_speed_10m,
        }, { headers: { "Cache-Control": "public, max-age=300, s-maxage=900" } });
      }
    }
  } catch {
    // Ping still works when the weather service is offline.
  }
  return new Response(null, { status: 503 });
}
