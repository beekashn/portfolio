"use client";

import { useEffect, useState } from "react";
import { Award, Bot, ChartNoAxesColumn, Check, ChevronLeft, ChevronRight, CircleCheck, Compass, Copy, History, Lock, Radio, RefreshCw, ScrollText, Shield, Trophy, UserPlus, Waves } from "lucide-react";
import { achievements, badges, challenges, signalBadges, type Leaderboard, type PlayerProfile } from "@/lib/hunt-badges";
import type { Progress } from "@/lib/hunt-terminal";
import { pingSheet } from "@/lib/ping-sheets";
import { siteUrl } from "@/lib/site-url";
import { HuntSelect } from "./hunt-select";
import { SelectItem } from "./ui/select";

const icons = [Waves, Radio, Compass, History, Award, Trophy, Bot];

export function Badges({ completed, earnedOnly = false, seasonId = 1, earned }: {
  completed: number; earnedOnly?: boolean; seasonId?: number; earned?: string[];
}) {
  const milestones = seasonId === 2 ? signalBadges : badges;
  const items = earned ? (seasonId === 2 ? achievements : [...badges, ...challenges]) : milestones;
  const unlocked = earned ?? milestones.filter(b => completed >= b.at).map(b => b.key);
  const count = items.filter(item => unlocked.includes(item.key)).length;
  if (earnedOnly && !count) return <p>No badges yet.</p>;
  return (
    <div className="hunt-badges">
      {!earned && <h3>Badges <span>{count}/{items.length}</span></h3>}
      <ul>
        {items.map(({ key, name, goal }, i) => {
          const done = unlocked.includes(key);
          if (earnedOnly && !done) return null;
          const Icon = done ? icons[i] ?? Award : Lock;
          return (
            <li key={key} data-earned={done}>
              <Icon size={18} aria-hidden="true" />
              <div>
                <strong><span className="sr-only">{done ? "Earned" : "Locked"} · </span>{name}</strong>
                <small>{goal}</small>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type Statistics = {
  startedAt: string | null;
  estimated: boolean;
  asOf: string;
  attempts: number;
  correct: number;
  missions: { id: number; title: string; tried: number; solved: number }[];
};

function percent(count: number, total: number) {
  return total ? Math.round(count / total * 1000) / 10 + "%" : "—";
}

function elapsed(start: string, end: string) {
  const seconds = Math.max(0, Math.floor((Date.parse(end) - Date.parse(start)) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  return [hours && hours + "h", (hours || minutes) && minutes + "m", seconds % 60 + "s"].filter(Boolean).join(" ");
}

export function useHuntStats(completed: number, seasonId = 1) {
  const [stats, setStats] = useState<Statistics | "error">();
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/hunt/stats?seasonId=" + seasonId, { cache: "no-store", signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Statistics unavailable");
        return response.json();
      })
      .then(data => { if (!controller.signal.aborted) setStats(data); })
      .catch(() => { if (!controller.signal.aborted) setStats("error"); });
    return () => controller.abort();
  }, [reload, completed, seasonId]);

  function refresh() {
    setStats(undefined);
    setReload(value => value + 1);
  }

  return { stats, refresh };
}

export function HuntMetrics({ stats, completedAt }: { stats: Statistics; completedAt?: string }) {
  return (
    <dl>
      {completedAt && <div><dt>Completed</dt><dd>{new Date(completedAt).toLocaleDateString("en-GB", {
        day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kathmandu",
      })}</dd></div>}
      <div>
        <dt>{completedAt ? "Time taken" : "Elapsed"}{stats.estimated && " (est.)"}</dt>
        <dd>{stats.startedAt ? elapsed(stats.startedAt, completedAt ?? stats.asOf) : "Not started"}</dd>
      </div>
      <div><dt>Attempts</dt><dd>{stats.attempts}</dd></div>
      <div><dt>Accuracy</dt><dd>{stats.attempts > 0 && `${stats.correct}/${stats.attempts} · `}{percent(stats.correct, stats.attempts)}</dd></div>
    </dl>
  );
}

export function HuntStatsDetails({ completedAt, stats, refresh, title = "Hunt statistics" }: ReturnType<typeof useHuntStats> & {
  completedAt?: string;
  title?: string;
}) {
  return (
    <>
      <div className="rank-heading">
        <h2>{title}</h2>
        <button type="button" aria-label="Refresh statistics" disabled={!stats} onClick={refresh}><RefreshCw size={15} /></button>
      </div>
      {!stats ? <p role="status">Loading statistics…</p> : stats === "error" ? (
        <p role="alert">Couldn’t load statistics. Use the refresh button to retry.</p>
      ) : (
        <div className="hunt-stats-content">
          <HuntMetrics stats={stats} completedAt={completedAt} />
          <small>{stats.estimated
            ? "Your start time wasn’t recorded. This estimate begins at your first saved hint, attempt or solve."
            : stats.startedAt ? "Time includes breaks between visits."
              : completedAt ? "Your start time wasn’t recorded." : "Start a mission to begin your timer."}</small>
          <h3>Mission solve rates</h3>
          <p>Players who solved each mission out of everyone who tried it. Each player counts once.</p>
          {stats.missions.length ? (
            <table aria-label="Solve rates across all players">
              <thead><tr><th>Mission</th><th>Solved / tried</th><th>Rate</th></tr></thead>
              <tbody>
                {stats.missions.map(({ id, title, solved, tried }) => (
                  <tr key={id}>
                    <th scope="row">{title}</th>
                    <td>{solved} / {tried}</td>
                    <td>{percent(solved, tried)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p>No active missions yet.</p>}
        </div>
      )}
    </>
  );
}

function InviteChallenger() {
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  const link = siteUrl + "/#hunt";

  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  return <div className="rank-invite">
    <button type="button" onClick={copyLink} aria-label="Invite a challenger, copy game link">
      <UserPlus size={17} />Invite a challenger
      {status === "copied" ? <Check size={16} /> : <Copy size={16} />}
    </button>
    <small role="status">{status === "copied" ? "Game link copied." : status === "manual"
      ? "Select and copy the game link below." : "Copy the game link to share with a friend."}</small>
    {status === "manual" && <input readOnly aria-label="Game link" value={link}
      onFocus={event => event.currentTarget.select()} />}
  </div>;
}

type Standing = Leaderboard["entries"][number];

function Standings({ entries, firstPage, seasonId }: {
  entries: Standing[]; firstPage: boolean; seasonId: number;
}) {
  const [selected, select] = useState<string | null>(null);
  const leaders = firstPage ? entries.slice(0, 3) : [];
  const solo = leaders.length === 1;
  const showMedals = firstPage && (entries.length === 2 || entries.length === 3);
  const active = leaders.find(entry => entry.username === selected);

  function player(entry: Standing, podium: boolean) {
    const { rank, username, xp, mine, completed } = entry;
    const handle = <strong data-mine={mine}>@{username}{mine && <span className="sr-only"> (you)</span>}</strong>;
    const solved = solo ? completed : null;
    const content = <>
      {podium && <span className="rank-ping" data-rank={rank} aria-hidden="true" />}
      <span className={podium || showMedals ? "sr-only" : "rank-number"}><span className="sr-only">Rank </span>{String(rank).padStart(2, "0")}</span>
      {!podium && showMedals && <svg className="rank-medal" data-rank={rank} aria-hidden="true" width="22" height="26" viewBox="0 0 22 26">
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
          <path d="M5 16v9l6-3 6 3v-9" />
          <circle cx="11" cy="10" r="8.5" />
        </g>
        <text x="11" y="14" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="600">{rank}</text>
      </svg>}
      {solved !== null ? <span className="rank-identity">
        {handle}
        <span>{solved === 8 && <CircleCheck size={14} />}{solved}/8 solved</span>
      </span> : handle}
      <span className="rank-score">{xp.toLocaleString("en-US")} XP</span>
    </>;
    const title = "#" + rank + " @" + username;
    if (podium || showMedals) return (
      <button type="button" className="rank-player" key={username + rank} title={title}
        aria-expanded={selected === username} onClick={() => select(selected === username ? null : username)}>
        {content}
      </button>
    );
    return (
      <details className="rank-entry" key={username + rank}>
        <summary className="rank-player" title={title}>{content}</summary>
        <small>{completed} solved</small>
        <Badges seasonId={seasonId} completed={completed} earnedOnly />
      </details>
    );
  }

  return <>
    {leaders.length > 0 && <div className={solo ? "rank-podium rank-solo" : "rank-podium"}>
      {leaders.map(entry => player(entry, true))}
    </div>}
    {active && <div className="rank-entry">
      {!solo && <small>#{active.rank} @{active.username} · {active.completed} solved</small>}
      <Badges seasonId={seasonId} completed={active.completed} earnedOnly />
    </div>}
    {solo && <InviteChallenger />}
    {(showMedals ? entries : entries.slice(leaders.length)).map(entry => player(entry, false))}
  </>;
}

type Season = PlayerProfile["seasons"][number];
type PlayerView = "leaderboard" | "profile" | "stats" | "badges" | "privacy";

function SeasonStats({ season }: { season: Season }) {
  const report = useHuntStats(season.completed, season.id);
  return <HuntStatsDetails {...report} completedAt={season.completedAt ?? undefined} title="Statistics" />;
}

function Rankings({ season, selector, join, guest }: {
  season: Pick<Season, "id" | "name">;
  selector: React.ReactNode;
  join: () => void;
  guest: boolean;
}) {
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [board, setBoard] = useState<Leaderboard | "error">();

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/hunt/leaderboard?seasonId=${season.id}&page=${page}`, { cache: "no-store", signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Rankings unavailable");
        return response.json();
      })
      .then(data => { if (!controller.signal.aborted) setBoard(data); })
      .catch(() => { if (!controller.signal.aborted) setBoard("error"); });
    return () => controller.abort();
  }, [season.id, page, reload]);

  function load(target: number) {
    setBoard(undefined);
    setPage(target);
    setReload(value => value + 1);
  }

  return <div className="hunt-players">
    <div className="rank-heading board-identity">
      {selector}
      <button type="button" className="board-count" title="Refresh leaderboard" disabled={!board} onClick={() => load(page)}>
        {board && board !== "error" ? board.total.toLocaleString("en-US") + (board.total === 1 ? " player" : " players")
          : <RefreshCw size={15} />}<span className="sr-only"> Refresh leaderboard</span>
      </button>
    </div>
    {!board ? <p role="status">Loading rankings…</p> : board === "error" ? (
      <p role="alert">Couldn’t load rankings. <button type="button" onClick={() => load(page)}>Retry</button></p>
    ) : <>
      {board.total === 0 && <p>Be the first to join the {season.name} leaderboard.</p>}
      <Standings entries={board.entries} firstPage={board.page === 1} seasonId={season.id} />
      {!board.myRank ? <button type="button" onClick={join}>
        {guest ? "Sign in to join" : "Leaderboard privacy"} <ChevronRight size={15} />
      </button> : !board.entries.some(entry => entry.mine) && <p>Your rank #{board.myRank}</p>}
      {board.pages > 1 && <div className="rank-pages">
        <button type="button" disabled={board.page === 1} onClick={() => load(board.page - 1)}><ChevronLeft size={15} /> Prev</button>
        <span>{board.page} / {board.pages}</span>
        <button type="button" disabled={board.page === board.pages} onClick={() => load(board.page + 1)}>Next <ChevronRight size={15} /></button>
      </div>}
    </>}
  </div>;
}

const titles = ["Listener", "Navigator", "Radio Operator", "Rescuer", "Investigator", "Signal Architect", "Twin Star Keeper"];

export function HuntPlayers({ view, progress: player, openProfile, openRewards, openStats, openCommunity, changeVisibility, saving, ghost }: {
  view: PlayerView;
  progress: Progress | null;
  openProfile: (privacy?: boolean) => void;
  openRewards?: () => void;
  openStats?: () => void;
  openCommunity?: () => void;
  changeVisibility?: (seasonId: number, listed: boolean) => Promise<boolean>;
  saving?: boolean;
  ghost?: boolean;
}) {
  const [snapshot, setSnapshot] = useState<PlayerProfile | "error">();
  const [reload, setReload] = useState(0);
  const [selected, select] = useState(ghost ? 2 : 1);
  const username = player?.username;

  useEffect(() => {
    if (!username) return;
    const controller = new AbortController();
    fetch("/api/hunt/profile", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Profile unavailable");
        const profile: PlayerProfile = await response.json();
        if (profile.username !== username) throw new Error("Account changed");
        if (!controller.signal.aborted) setSnapshot(profile);
      })
      .catch(() => { if (!controller.signal.aborted) setSnapshot("error"); });
    return () => controller.abort();
  }, [username, reload]);

  if (!player) return <Rankings season={{ id: 1, name: "Lost Ping" }} selector={<h2>Lost Ping</h2>} guest join={() => openProfile()} />;
  if (!snapshot || snapshot === "error") return <div className="hunt-players">
    {!snapshot ? <p role="status">Loading profile…</p> : <p role="alert">Couldn’t load profile. <button type="button"
      onClick={() => { setSnapshot(undefined); setReload(value => value + 1); }}>Retry</button></p>}
  </div>;

  const { seasons, earned } = snapshot;
  const season = seasons.find(s => s.id === selected) ?? seasons[0];
  const selector = seasons.length === 1 ? <h2>{season.name}</h2> :
    <HuntSelect label={view === "stats" ? "Statistics season" : "Leaderboard season"} value={String(season.id)}
      onChange={value => select(Number(value))}>
      {seasons.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
    </HuntSelect>;
  if (view === "leaderboard") return <Rankings key={season.id} season={season} selector={selector}
    guest={false} join={() => openProfile(true)} />;
  if (view === "stats") return <div className="hunt-players hunt-stats">
    <div className="rank-heading board-identity">
      <button type="button" onClick={() => openProfile()}><ChevronLeft size={15} /> Profile</button>
      {selector}
    </div>
    <SeasonStats key={season.id} season={season} />
  </div>;

  const lost = seasons.find(s => s.id === 1);
  const signal = seasons.find(s => s.id === 2);
  const level = earned.includes("completionist") ? 7 : signal?.completedAt ? 6 : signal?.completed ? 5 : lost?.completedAt ? 4 :
    (lost?.completed ?? 0) >= 6 ? 3 : (lost?.completed ?? 0) >= 3 ? 2 : 1;
  const available = signal ? achievements : [...badges, ...challenges];
  const total = seasons.reduce((sum, s) => sum + s.total, 0);
  const solved = seasons.reduce((sum, s) => sum + s.completed, 0);
  const xp = seasons.reduce((sum, s) => sum + s.xp, 0);

  return <div className="hunt-players profile-menu">
    <div className="profile-identity" data-complete={level === 7 || undefined}>
      <i aria-hidden="true" style={{ backgroundImage: "url(" + pingSheet("wave", player.skin) + ")" }} />
      <div><h2>@{username}</h2><small>Level {level} · {titles[level - 1]} · {xp.toLocaleString("en-US")} XP</small></div>
    </div>
    <button type="button" className="profile-link" onClick={openStats}>
      <ChartNoAxesColumn size={16} />Statistics<span>{solved}/{total}</span><ChevronRight size={15} />
    </button>
    <details className="profile-fold" open={view === "badges"}>
      <summary><Award size={16} />Achievements<span>{available.filter(a => earned.includes(a.key)).length}/{available.length}</span><ChevronRight size={15} /></summary>
      <Badges completed={solved} earned={earned} seasonId={signal ? 2 : 1} />
    </details>
    <button type="button" className="profile-link" onClick={openCommunity}>
      <Radio size={16} />Community Events<ChevronRight size={15} />
    </button>
    {lost?.completedAt && <button type="button" className="profile-link" onClick={openRewards}>
      <ScrollText size={16} />Certificate &amp; rewards<ChevronRight size={15} />
    </button>}
    <details className="profile-fold privacy-settings" open={view === "privacy"}>
      <summary><Shield size={16} />Leaderboard privacy<ChevronRight size={15} /></summary>
      {seasons.map(s => <div key={s.id} className="player-privacy">
        <span>{s.name}</span>
        <HuntSelect label={s.name + " leaderboard visibility"} value={s.listed ? "public" : "private"} disabled={saving}
          onChange={async value => {
            const listed = value === "public";
            if (await changeVisibility?.(s.id, listed)) {
              setSnapshot({ ...snapshot, seasons: seasons.map(item => item.id === s.id ? { ...item, listed } : item) });
            }
          }}>
          <SelectItem value="private">Private</SelectItem>
          <SelectItem value="public">Public</SelectItem>
        </HuntSelect>
      </div>)}
      <small>Public shows your GitHub handle, rank, XP, solves and mission badges. Switching to private keeps your progress.</small>
    </details>
  </div>;
}
