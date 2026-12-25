"use client";

import { MapPin, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { report as weatherReport, usePokharaWeather } from "@/components/ping-environment";
import { usePokharaSky } from "@/components/theme-provider";
import { useThemeToggle } from "@/components/theme-toggle";
import { pokharaMidnight, skyTime, type Sky } from "@/lib/pokhara-sky";
import { profile } from "@/lib/site-data";

const wrap = (minutes: number) => (minutes % 1440 + 1440) % 1440;
const hint = "Click or drag vertically to switch themes. Drag sideways or use the arrow keys to explore the day.";

export function skyStyle(sky: Sky | null) {
  if (!sky) return;
  const { night, warm, morning, twilight, moonlight, stars, blue } = sky;
  return {
    "--star-light": stars,
    "--horizon": night ? twilight : warm,
    "--horizon-color": night ? "#ae6487" : morning ? "#ff9e96" : "#ffab58",
    "--blue-hour": blue,
    "--ridge-light": night ? .56 + .45 * moonlight + .18 * twilight : 1.15,
    "--ridge-hue": night ? 205 + 42 * twilight : morning ? -19 * warm : 5 * warm,
    "--ridge-warmth": warm,
    "--moon-size": 384400 / sky.moon.distance,
  } as CSSProperties;
}

function moonShadow(fraction: number) {
  const radius = 50 - 100 * fraction;
  return `M0 -50 A50 50 0 0 0 0 50 A${Math.abs(radius)} 50 0 0 ${radius < 0 ? 1 : 0} 0 -50 Z`;
}

function bearing(angle: number) {
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(angle / 45) % 8];
}

export function SkyToggle({ companion = false }: { companion?: boolean }) {
  const { isDark, toggleTheme } = useThemeToggle();
  const { sky, preview, seek } = usePokharaSky();
  const moon = sky?.moon;
  const lunar = companion || isDark;
  const body = lunar ? moon : sky?.sun;
  const visible = companion ? !!sky?.daylightMoon : !isDark || !!(sky?.moonUp || sky?.override);
  const drag = useRef({ id: -1, x: 0, y: 0, distance: 1, axis: "", minutes: 0, previous: null as number | null });
  // Compress the real bearings into the clear area beside the headline.
  const direction = body ? Math.sin(body.azimuth * Math.PI / 180) : 0;
  const height = body ? Math.max(0, body.altitude) / 90 : .5;
  const x = companion ? 62 - direction * 3 : sky?.override ? 81 : 83 - direction * 5;
  const y = sky?.override ? 28 : companion ? 23 - height * 6 : 30 - height * 10;
  const description = sky && body
    ? `${lunar ? moon!.name : "Sun"}, ${sky.period}, ${skyTime(sky.date)} in Pokhara. ${hint}`
    : hint;

  function move(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (start.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!start.axis && Math.hypot(dx, dy) > 6) start.axis = Math.abs(dx) > Math.abs(dy) ? "time" : "theme";
    const button = event.currentTarget;
    if (start.axis === "time") {
      seek(wrap(start.minutes + Math.round(dx * 1440 / Math.min(720, innerWidth * .6))));
    } else if (start.axis === "theme") {
      button.toggleAttribute("data-reverse", (dy < 0) !== isDark);
      const progress = Math.min(1, Math.abs(dy) / start.distance);
      button.style.setProperty("--sky-progress", String(isDark ? 1 - progress : progress));
    }
  }

  function finish(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    if (event.pointerId !== start.id) return;
    const released = event.type === "pointerup";
    if (released) move(event);
    else if (start.axis === "time") seek(start.previous);
    start.id = -1;
    const button = event.currentTarget;
    delete button.dataset.dragging;
    const reset = () => button.style.removeProperty("--sky-progress");
    if (released && start.axis === "theme" && Math.abs(event.clientY - start.y) >= start.distance / 3) {
      void toggleTheme(button, reset);
    } else reset();
  }

  return (
    <button type="button" className={companion ? "hero-sun hero-companion" : "hero-sun"}
      style={{ "--sky-x": `${x}%`, "--sky-y": `${y}%` } as CSSProperties}
      data-visible={visible}
      data-body={lunar ? "moon" : "sun"} aria-label={description}
      aria-keyshortcuts="ArrowLeft ArrowRight Escape" data-no-click-spark data-lenis-prevent-touch
      onKeyDown={event => {
        if (sky && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
          event.preventDefault();
          seek(wrap(sky.minutes + (event.key === "ArrowRight" ? 15 : -15)));
        }
      }}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0 || drag.current.id !== -1) return;
        const button = event.currentTarget;
        button.setPointerCapture(event.pointerId);
        button.dataset.dragging = "";
        drag.current = {
          id: event.pointerId, x: event.clientX, y: event.clientY, distance: button.offsetWidth * 1.5,
          axis: "", minutes: sky?.minutes ?? 0, previous: preview,
        };
      }}
      onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
      onClick={event => {
        if (event.detail && drag.current.axis) return;
        event.currentTarget.removeAttribute("data-reverse");
        void toggleTheme(event.currentTarget);
      }}
    >
      {moon && (
        <svg className="hero-moon" viewBox="-50 -50 100 100" aria-hidden="true">
          <path d={moonShadow(moon.fraction)} transform={`rotate(${moon.rotation})`}
            fill={companion ? "var(--sky)" : "#0c1015"} fillOpacity={companion ? 1 : .88} />
        </svg>
      )}
    </button>
  );
}

function HourTicks({ start = 0, forecast = false }: { start?: number; forecast?: boolean }) {
  return (
    <div className="sky-hours" aria-hidden="true">
      {Array.from({ length: 25 }, (_, tick) => {
        const hour = (start + tick) % 24;
        const label = forecast && !tick ? "Now" : `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
        return <span key={tick}>{tick % 6 === 0 && <span>{label}</span>}</span>;
      })}
    </div>
  );
}

function SkyDetails({ sky }: { sky: Sky }) {
  const { seek, preview, live, manual } = usePokharaSky();
  const { sun, moon, times, lunar, daylight, untilSunset } = sky;
  const midnight = pokharaMidnight(sky.date.getTime());
  const percent = (date: Date) => (date.getTime() - midnight) * 100 / 86_400_000;
  const rise = percent(times.sunrise!);
  const noon = percent(times.solarNoon);
  const set = percent(times.sunset!);
  const cursor = sky.minutes * 100 / 1439;
  const selected = skyTime(sky.date);
  const [clock, meridiem] = selected.split(/\s/);
  const duration = (minutes: number) => `${minutes >= 60 ? Math.floor(minutes / 60) + "h " : ""}${minutes % 60}m`;
  const events = [
    ["Sunrise", times.sunrise], ["Solar noon", times.solarNoon], ["Sunset", times.sunset],
    ["Moonrise", lunar.rise], ["Peak", lunar.transit], ["Moonset", lunar.set],
  ] as const;
  return (
    <>
      <div className="sky-summary">
        <div className="sky-reading">{clock} <small>{meridiem}</small></div>
        <span>{preview === null ? "Local time" : "Preview time"}</span>
        <h4>{sky.period}</h4>
        <span>{sky.naturalNight ? `Daylight ${duration(daylight)}` : `Sunset in ${duration(untilSunset)}`}</span>
      </div>
      <div className="sky-caption">
        <h4>Sun’s path</h4>
        {preview !== null || manual
          ? <button type="button" onClick={live}>Return to live</button>
          : <span>Today in Pokhara</span>}
      </div>
      <div className="sky-timeline" style={{
        "--rise": `${rise}%`, "--noon": `${noon}%`, "--set": `${set}%`, "--playhead": `${cursor}%`,
      } as CSSProperties}>
        <div className="sky-track" aria-hidden="true">
          <svg viewBox="0 0 100 40" preserveAspectRatio="none">
            <path d={`M${rise} 30 Q${(rise + noon) / 2} 6 ${noon} 6 T${set} 30`}
              fill="none" stroke="white" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="sky-crossing" style={{ left: "var(--rise)" }} />
          <span className="sky-crossing" style={{ left: "var(--set)" }} />
          <span className="sky-playhead" />
        </div>
        <HourTicks />
        <input type="range" min="0" max="1439" value={sky.minutes} aria-label="Preview Pokhara time"
          aria-valuetext={`${selected}, ${sky.period}`} onChange={event => seek(event.target.valueAsNumber)} />
      </div>
      <div className="sky-facts">
        <div className="sky-body">
          <h4>Sun</h4>
          <span>{sun.altitude.toFixed(1)}° {bearing(sun.azimuth)} · {sky.naturalNight ? "Below horizon" : `${duration(daylight)} of daylight`}</span>
        </div>
        <dl className="sky-data">
          {events.slice(0, 3).map(([name, date]) => <div key={name}><dt>{name}</dt><dd>{skyTime(date)}</dd></div>)}
        </dl>
        <div className="sky-body">
          <svg aria-hidden="true" className="sky-phase" viewBox="-50 -50 100 100">
            <path d={moonShadow(moon.fraction)} transform={`rotate(${moon.rotation})`} fill="#101722" fillOpacity=".88" />
          </svg>
          <div>
            <h4>{moon.name} · {Math.round(moon.fraction * 100)}% lit</h4>
            {sky.moonUp ? `${moon.altitude.toFixed(1)}° ${bearing(moon.azimuth)}` : "Below horizon"} · {Math.round(moon.distance).toLocaleString("en-US")} km
          </div>
        </div>
        <dl className="sky-data">
          {events.slice(3).map(([name, date]) => <div key={name}><dt>{name}</dt><dd>{skyTime(date)}</dd></div>)}
        </dl>
      </div>
    </>
  );
}

function WeatherDetails({ weather }: { weather: ReturnType<typeof usePokharaWeather> }) {
  const { now } = usePokharaSky();
  const [selected, select] = useState<number | null>(null);
  if (!weather) return <p className="py-4">Weather details are temporarily unavailable.</p>;
  // Keep the selected hour stable when a new weather update arrives.
  const hours = weather.hours ?? [];
  const index = hours.findIndex(hour => hour.time === selected) + 1;
  const reading = index ? weatherReport(hours[index - 1]) : weather;
  const { temperature, condition, feelsLike, high, low, humidity, wind, clouds, time, visibility, precipitation, uv } = reading;
  const midnight = pokharaMidnight(weather.time ?? 0);
  const label = index && time
    ? `${time >= pokharaMidnight(now ?? midnight) + 86_400_000 ? "Tomorrow" : "Today"} · ${skyTime(new Date(time))}`
    : skyTime(now === null ? null : new Date(now));
  const samples = [weather, ...hours];
  const temps = samples.map(sample => sample.temperature);
  const min = Math.min(...temps);
  const spread = Math.max(...temps) - min;
  const y = (temp: number) => spread ? 82 - 64 * (temp - min) / spread : 50;
  const points = temps.map((temp, i) => `${i * 100 / 24},${y(temp)}`).join(" ");
  const colors = samples.map(({ day }, i) => {
    if (i && day !== samples[i - 1].day) return day ? "#ec9f84" : "#ed904f";
    if (samples[i + 1] && day !== samples[i + 1].day || i > 1 && day !== samples[i - 2].day) {
      return day ? "#80b1ca" : "#645585";
    }
    return day ? "#3986b7" : "#222e54";
  });
  const metrics = [
    ["Precip. chance", precipitation, "%"],
    ["Humidity", humidity, "%"],
    ["Wind speed", wind, " km/h"],
    ["Cloud cover", clouds, "%"],
    ["Visibility", visibility, " km"],
    ["UV index", uv, ""],
  ] as const;
  return (
    <>
      <div className="sky-summary">
        <div className="sky-reading">{temperature}<small>°C</small></div>
        <span>{feelsLike != null ? `Feels like ${feelsLike}°` : "Temperature"}</span>
        <h4>{condition}</h4>
        <span>{low != null && high != null ? `High ${high}° · Low ${low}°` : "Conditions"}</span>
      </div>
      <div className="sky-caption">
        <h4>Hourly forecast</h4>
        <span>{index ? label : `Now · ${label}`}</span>
      </div>
      {hours.length === 24 ? (
        <div className="sky-timeline" style={{ "--playhead": `${index * 100 / 24}%` } as CSSProperties}>
          <div className="weather-curve" aria-hidden="true" style={{ background: `linear-gradient(to right, ${colors.join(",")})` }}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <polygon points={`0,100 ${points} 100,100`} fill="#08142c" opacity=".3" />
              <polyline points={points} fill="none" stroke="white" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </svg>
            <span className="sky-playhead" />
            <span className="weather-point" style={{ top: `${y(temperature)}%` }} />
            <span className="weather-value" style={{ top: y(temperature) < 50 ? "60%" : "10%" }}>{temperature}°</span>
          </div>
          <HourTicks forecast start={Math.floor(((weather.time ?? 0) - midnight) / 3_600_000)} />
          <input type="range" min="0" max="24" value={index} aria-label="Pokhara hourly weather"
            aria-valuetext={`${label}, ${temperature}°C, ${condition}, ${wind} km/h wind${precipitation != null ? `, ${precipitation}% chance of precipitation` : ""}`}
            onChange={event => select(hours[event.target.valueAsNumber - 1]?.time ?? null)} />
        </div>
      ) : <p>Hourly forecast unavailable</p>}
      <div className="sky-facts">
        <dl className="sky-data weather-data">
          {metrics.map(([name, value, unit]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value == null ? "—" : `${value}${unit}`}</dd>
            </div>
          ))}
        </dl>
        <p className="weather-credit">Weather by Open-Meteo</p>
      </div>
    </>
  );
}

export function SkyClock() {
  const { sky, preview, seek, manual, live } = usePokharaSky();
  const weather = usePokharaWeather();
  const [panel, setPanel] = useState<"sky" | "weather" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const dragStart = useRef(0);
  const control = useRef<HTMLButtonElement>(null);
  const temperature = useRef<HTMLButtonElement>(null);
  const exploring = preview !== null;
  const open = panel !== null;
  useLayoutEffect(() => {
    if (!open) return;
    const element = dialog.current!;
    const mobile = matchMedia("(max-width: 48rem), (max-width: 60rem) and (max-height: 36rem)");
    function present() {
      element.close();
      element.style.removeProperty("translate");
      if (mobile.matches) element.showModal();
      else element.show();
    }
    present();
    mobile.addEventListener("change", present);
    return () => {
      mobile.removeEventListener("change", present);
      element.close();
    };
  }, [open]);
  function toggle(next: "sky" | "weather") {
    document.querySelector<HTMLElement>("#ping-tip:popover-open")?.hidePopover();
    setPanel(panel === next ? null : next);
  }
  const dismiss = useCallback(() => {
    setPanel(null);
    const trigger = panel === "weather" ? temperature.current : control.current;
    (trigger ?? control.current)?.focus({ preventScroll: true });
  }, [panel]);
  useEffect(() => {
    if (!panel && !exploring) return;
    function close(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (panel) dismiss();
      if (panel !== "weather") seek(null);
    }
    function leave() {
      if (document.getElementById("home")!.getBoundingClientRect().bottom <= 0) {
        setPanel(null);
        seek(null);
      }
    }
    function outside(event: Event) {
      if (event.target instanceof Element && !event.target.closest(".sky-clock, .hero-sun")) setPanel(null);
    }
    if (panel) document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", close);
    window.addEventListener("scroll", leave, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", close);
      window.removeEventListener("scroll", leave);
      if (!document.getElementById("home")?.getClientRects().length) seek(null);
    };
  }, [panel, exploring, seek, dismiss]);
  return (
    <div className="sky-clock" data-no-click-spark>
      <button type="button" ref={control} aria-expanded={panel === "sky"} aria-controls="sky-info"
        onClick={() => toggle("sky")} title="Explore Pokhara’s sky">
        <MapPin size={17} className="text-signal" aria-hidden="true" />
        {exploring && sky ? `Preview · ${skyTime(sky.date)}` : profile.location}
      </button>
      {(manual || exploring) && <button type="button" className="sky-live" onClick={() => {
        live();
        setPanel(null);
        control.current?.focus({ preventScroll: true });
      }} aria-label="Follow the live Pokhara sky">Live</button>}
      {weather && (
        <button type="button" ref={temperature} aria-expanded={panel === "weather"} aria-controls="sky-info"
          aria-label={`Pokhara weather details, ${weather.temperature}°C, ${weather.condition}`}
          onClick={() => toggle("weather")}>
          <span aria-hidden="true" className="mx-1.5 h-3.5 w-px bg-border-strong max-[26rem]:mx-0.5" />
          <weather.Icon size={17} className="text-signal" aria-hidden="true" />
          {weather.temperature}°C
          <span className="hidden sm:inline">{weather.condition}</span>
        </button>
      )}
      <dialog id="sky-info" ref={dialog} data-open={open} data-panel={panel} data-lenis-prevent
        aria-label={panel === "weather" ? "Pokhara weather" : "Pokhara sky"}
        onCancel={dismiss}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientY < bounds.top || event.clientX < bounds.left || event.clientX > bounds.right) dismiss();
        }}>
        <div className="sky-grip" aria-hidden="true"
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            dragStart.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              dialog.current!.style.translate = `0 ${Math.max(0, event.clientY - dragStart.current)}px`;
            }
          }}
          onPointerUp={event => {
            if (event.currentTarget.hasPointerCapture(event.pointerId) && event.clientY - dragStart.current > 64) dismiss();
          }}
          onLostPointerCapture={() => dialog.current?.style.removeProperty("translate")}
        />
        <div className="sky-heading">
          <h3>Pokhara</h3>
          <button type="button" aria-pressed={panel === "sky"} onClick={() => setPanel("sky")}>Sky</button>
          {weather && <button type="button" aria-pressed={panel === "weather"} onClick={() => setPanel("weather")}>Weather</button>}
          <button type="button" className="sky-close" aria-label="Close details" onClick={dismiss}>
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        {panel && <>
          <div className="sky-view" inert={panel !== "sky"}>
            {sky && <SkyDetails sky={sky} />}
          </div>
          <div className="sky-view weather-view" inert={panel !== "weather"}>
            <WeatherDetails weather={weather} />
          </div>
        </>}
      </dialog>
    </div>
  );
}
