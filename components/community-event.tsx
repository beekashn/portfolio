"use client";

import { useEffect, useState } from "react";
import { Award, ChevronLeft, ChevronRight, Trophy } from "lucide-react";
import type { Beacon, BeaconAction } from "@/lib/ctf/community";
import { HuntSelect } from "./hunt-select";
import { SelectItem } from "./ui/select";
import "./community-event.css";

const url = "/api/hunt/community";
const localTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kathmandu", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
});
const messages: Record<string, string> = {
  credited: "Fragment recovered. Your contribution is saved.",
  already: "Already contributed this week.",
  correct: "Practice solved. The event score stays unchanged.",
  incorrect: "Incorrect flag. Try again.",
  invalid: "Use BIKASH{your_answer}.",
  limited: "Five attempts in a minute. Wait a minute and try again.",
  stale: "The event changed. Check the latest signal.",
  saved: "Standings preference saved.",
};

function Countdown({ until }: { until: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((until - now) / 1000));
  return <>{Math.floor(seconds / 86400)}d {Math.floor(seconds / 3600) % 24}h {Math.floor(seconds / 60) % 60}m {seconds % 60}s</>;
}

function BeaconArt({ stage }: { stage: number }) {
  return <svg className="beacon-art" viewBox="0 0 360 84" aria-hidden="true">
    <path fill="var(--surface)" d="M0 58 45 18 58 28 67 24 109 49 135 43 180 66 230 35 251 42 301 11 360 56V69H0Z" />
    <path fill="none" stroke="var(--rule)" d="M0 58 45 18 58 28 67 24 109 49 135 43 180 66 230 35 251 42 301 11 360 56M0 69H360M27 74h50m3 6h35m130-3h58m-19-4h44" />
    <path fill="none" stroke="currentColor" d="M172 68 180 31 188 68ZM175 56h10m-11 6h12m-18 12h24m-19 6h14" />
    <circle cx="180" cy="30" r="3" fill="currentColor" />
    {[1, 2, 3, 4].map(n => <path key={n} transform={`translate(180 30) scale(${n})`}
      vectorEffect="non-scaling-stroke" fill="none" strokeWidth="2"
      stroke={n <= stage ? "currentColor" : "var(--rule)"} d="M-6 -6q-5 6 0 12M6 -6q5 6 0 12" />)}
  </svg>;
}

export default function CommunityEvent({ signedIn, signIn, back }: {
  signedIn: boolean; signIn: () => void; back: () => void;
}) {
  const [reading, setReading] = useState<{ data: Beacon | null; received: number }>();
  const [stale, setStale] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [week, setWeek] = useState(0);
  const [hint, setHint] = useState(0);
  const [reload, setReload] = useState(0);
  const [reveal, setReveal] = useState(false);
  const event = reading?.data;

  useEffect(() => {
    let timer: number;
    let controller: AbortController;
    let delay = 5000;
    async function refresh() {
      window.clearTimeout(timer);
      controller?.abort();
      if (document.hidden) return;
      controller = new AbortController();
      const { signal } = controller;
      try {
        const response = await fetch(`${url}?week=${week}&hint=${hint}`, { cache: "no-store", signal });
        if (!response.ok) throw new Error();
        const data: Beacon | null = await response.json();
        if (signal.aborted) return;
        setReading({ data, received: Date.now() });
        setStale(false);
        delay = 5000;
        const boundary = data?.next ? Math.max(250, data.next - data.now) : Infinity;
        timer = window.setTimeout(refresh, Math.min(60000, boundary));
      } catch {
        if (signal.aborted) return;
        setStale(true);
        timer = window.setTimeout(refresh, delay);
        delay = Math.min(delay * 2, 120000);
      }
    }
    void refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller?.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [week, hint, reload]);

  useEffect(() => {
    if (!event?.unlocked) return;
    try {
      if (!localStorage.getItem("phewa-beacon-revealed")) {
        setReveal(true);
        localStorage.setItem("phewa-beacon-revealed", "1");
      }
    } catch { /* The static reconstruction is always available. */ }
  }, [event?.unlocked]);

  async function send(action: BeaconAction) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action),
      });
      if (response.status === 401) return setMessage("Sign in again to continue.");
      const result = await response.json();
      setMessage(messages[result.status] ?? "Could not confirm the change. Check your progress.");
    } catch {
      setMessage("Could not confirm the change. Check your progress.");
    } finally {
      setBusy(false);
      setReload(n => n + 1);
    }
  }

  const puzzle = signedIn ? event?.puzzle : null;
  const credited = puzzle && event && !event.closed && event.credits.includes(puzzle.week);
  return <section className="hunt-players profile-menu community-event" aria-label="Community Events">
    <button type="button" onClick={back}><ChevronLeft size={15} />{signedIn ? "Profile" : "Terminal"}</button>
    {stale && <p role="status">{reading ? "Showing the last reading." : "Signal unavailable."} <button type="button" onClick={() => setReload(n => n + 1)}>Retry</button></p>}
    {!reading && !stale && <p role="status">Checking the relay…</p>}
    {reading && !event && <p>No active signal. Check back for the next community event.</p>}
    {event && reading && <>
      <h2>{event.title}</h2>
      <div data-reveal={reveal || undefined}>
        <BeaconArt stage={event.stage} />
        <div className="rank-heading">
          <strong>{event.count} / {event.target} fragments</strong>
          <span>{event.people} {event.people === 1 ? "contributor" : "contributors"}</span>
        </div>
        {event.signal && <p>{event.signal}</p>}
        {event.epilogue && <p className="beacon-story">{event.epilogue}</p>}
      </div>
      {!!event.credits.length && <p className="beacon-patch"><Award size={16} /> Beacon patch earned
        {event.unlocked && " · Run equip beacon to wear the finish."}</p>}
      <div className="beacon-week">
        <strong>{event.paused ? "Event paused" : event.closed ? "Practice archive" :
          event.live ? "Week " + event.live + " of 4" : "No active signal"}</strong>
        {event.next && !event.paused && <small>{event.live ? "Closes" : "Opens"} {localTime.format(event.next)} NPT · <Countdown until={reading.received + event.next - event.now} /></small>}
        {!signedIn && !event.paused && (event.live || event.closed) && <button type="button" onClick={signIn}>
          Sign in with GitHub to {event.closed ? "practice" : "contribute"}
        </button>}
        {signedIn && event.closed && !event.paused && <>
          <small>Practice earns no fragments or XP.</small>
          {event.archive.map(n => <button type="button" key={n} aria-pressed={week === n} disabled={busy}
            onClick={() => { setMessage(""); setWeek(n); setHint(0); }}>Week {n}</button>)}
        </>}
        {credited ? !message && <p>Already contributed this week.</p> : puzzle && (!event.closed || puzzle.week === week) && <>
          <h3>{puzzle.title}</h3>
          <p>{puzzle.task}</p>
          <pre>{puzzle.evidence}</pre>
          {puzzle.hint ? <p>Hint · {puzzle.hint}</p> :
            <button type="button" onClick={() => setHint(puzzle.week)}>Show hint</button>}
          <form key={puzzle.week + String(event.closed)} onSubmit={e => {
            e.preventDefault();
            const form = e.currentTarget;
            const answer = String(new FormData(form).get("answer"));
            form.reset();
            void send({ answer, week: puzzle.week, requestId: crypto.randomUUID(), practice: event.closed });
          }}>
            <input aria-label="Event flag" name="answer" required maxLength={128} autoComplete="off" spellCheck={false}
              autoCapitalize="off" placeholder="BIKASH{your_answer}" disabled={busy} />
            <button type="submit" disabled={busy || stale}>{busy ? "Saving…" : "Submit"}</button>
          </form>
        </>}
        <p role="status">{message}</p>
      </div>
      <details className="profile-fold">
        <summary><Trophy size={16} />Event standings<ChevronRight size={15} /></summary>
        {signedIn && <div className="player-privacy">
          <span>My listing</span>
          <HuntSelect label="Event visibility" value={event.listed ? "public" : "private"} disabled={busy || stale}
            onChange={value => void send({ listed: value === "public" })}>
            <SelectItem value="private">Private</SelectItem>
            <SelectItem value="public">Public</SelectItem>
          </HuntSelect>
        </div>}
        <small>Public shows your GitHub handle, rank and credited weeks. Private contributions still count.</small>
        {!event.board.length && <p>No public entries yet.</p>}
        {event.board.map((p, i) => <div className="rank-heading" key={i}>
          <span>#{p.rank} @{p.username}</span><span>{p.weeks} / 4</span>
        </div>)}
      </details>
    </>}
  </section>;
}
