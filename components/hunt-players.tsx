"use client";

import { useEffect, useState } from "react";
import { Award, Bot, ChartNoAxesColumn, ChevronLeft, ChevronRight, Compass, History, Lock, Radio, RefreshCw, Trophy, Waves } from "lucide-react";
import { badges, type Leaderboard } from "@/lib/hunt-badges";
import type { Progress } from "@/lib/hunt-terminal";

const icons = [Waves, Radio, Compass, History, Award, Trophy, Bot];

export function Badges({ completed, earnedOnly = false }: { completed: number; earnedOnly?: boolean }) {
  const count = badges.filter(badge => completed >= badge.at).length;
  if (earnedOnly && !count) return <p>No badges yet.</p>;
  return (
    <div className="hunt-badges">
      <h3>Badges <span>{count}/{badges.length}</span></h3>
      <ul>
        {badges.map(({ at, name, goal }, i) => {
          const earned = completed >= at;
          if (earnedOnly && !earned) return null;
          const Icon = earned ? icons[i] : Lock;
          return (
            <li key={name} data-earned={earned}>
              <Icon size={18} aria-hidden="true" />
              <div>
                <strong><span className="sr-only">{earned ? "Earned" : "Locked"} · </span>{name}</strong>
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

export function useHuntStats(completed: number) {
  const [stats, setStats] = useState<Statistics | "error">();
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/hunt/stats", { cache: "no-store", signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Statistics unavailable");
        return response.json();
      })
      .then(data => { if (!controller.signal.aborted) setStats(data); })
      .catch(() => { if (!controller.signal.aborted) setStats("error"); });
    return () => controller.abort();
  }, [reload, completed]);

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

export function HuntStats({ player, back }: { player: Progress; back: () => void }) {
  const report = useHuntStats(player.completed);
  return (
    <div className="hunt-players hunt-stats">
      <button type="button" onClick={back}><ChevronLeft size={15} /> Profile</button>
      <HuntStatsDetails {...report} completedAt={player.completedAt} />
    </div>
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
              : completedAt ? "Your start time wasn’t recorded." : "Run hunt to start your timer."}</small>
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

export function HuntPlayers({ view, progress: player, openProfile, openRewards, openStats, changeVisibility, saving }: {
  view: "profile" | "leaderboard";
  progress: Progress | null;
  openProfile: () => void;
  openRewards?: () => void;
  openStats?: () => void;
  changeVisibility?: () => void;
  saving?: boolean;
}) {
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [board, setBoard] = useState<Leaderboard | "error">();
  const needsRanks = view === "leaderboard" || player?.listed;

  useEffect(() => {
    if (!needsRanks) return;
    const controller = new AbortController();
    fetch(`/api/hunt/leaderboard?page=${page}`, { cache: "no-store", signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Rankings unavailable");
        return response.json();
      })
      .then(data => { if (!controller.signal.aborted) setBoard(data); })
      .catch(() => { if (!controller.signal.aborted) setBoard("error"); });
    return () => controller.abort();
  }, [needsRanks, page, reload]);

  function load(target: number) {
    setBoard(undefined);
    setPage(target);
    setReload(value => value + 1);
  }

  const error = board === "error" && (
    <p role="alert">Couldn’t load rankings. <button type="button" onClick={() => load(page)}>Retry</button></p>
  );

  if (view === "profile" && player) {
    return (
      <div className="hunt-players">
        <h2>Player profile</h2>
        <div className="player-handle">
          <strong>@{player.username}</strong>
          <span>{player.listed ? "Public" : "Private"}</span>
        </div>
        <div className="player-stats">
          <strong>{player.xp} XP</strong>
          <span>{player.completed}/{player.missions.length} solved</span>
          {player.listed && board && board !== "error" && board.myRank && <span>Rank #{board.myRank}</span>}
        </div>
        {error}
        <button type="button" className="player-stat-link" onClick={openStats}>
          <ChartNoAxesColumn size={16} /> Hunt statistics <ChevronRight size={15} />
        </button>
        {player.completedAt ? (
          <button type="button" className="player-rewards" onClick={openRewards}>
            <Trophy size={16} /> View completion rewards <ChevronRight size={15} />
          </button>
        ) : <p>Finish all eight missions to unlock Golden Ping, your certificate and the Sunrise theme.</p>}
        <div className="player-privacy">
          <p id="hunt-visibility">{player.listed
            ? "Anyone can see your GitHub username, rank, XP, solve count and badges. Leaving keeps your progress."
            : "Joining shares your GitHub username, rank, XP, solve count and badges publicly. You can leave anytime."}</p>
          <button type="button" aria-describedby="hunt-visibility" disabled={saving} onClick={changeVisibility}>
            {saving ? "Saving…" : player.listed ? "Leave leaderboard" : "Join leaderboard"}
          </button>
        </div>
        <Badges completed={player.completed} />
      </div>
    );
  }

  return (
    <div className="hunt-players">
      <div className="rank-heading">
        <h2>Leaderboard</h2>
        <button type="button" aria-label="Refresh leaderboard" onClick={() => load(page)}><RefreshCw size={15} /></button>
      </div>
      <p>Ranked by XP. Equal scores share a rank.</p>
      {error || (!board ? <p role="status">Loading rankings…</p> : board !== "error" && (
        <>
          <div className="rank-summary">
            <span>{board.total} {board.total === 1 ? "player" : "players"}</span>
            {board.myRank ? <strong>Your rank #{board.myRank}</strong>
              : <button type="button" onClick={openProfile}>{player ? "Manage visibility" : "Sign in to join"} <ChevronRight size={15} /></button>}
          </div>
          {board.total === 0 && <p>No one has joined yet. Be the first to share your progress.</p>}
          {board.entries.map((entry, index) => (
            <details className="rank-entry" key={index} data-mine={entry.mine}>
              <summary>
                <span>#{entry.rank}</span>
                <span>
                  <strong>@{entry.username}</strong>{entry.mine && " (you)"}
                  <small>{entry.completed} solved</small>
                </span>
                <b>{entry.xp} XP</b>
                <ChevronRight size={14} aria-hidden="true" />
              </summary>
              <Badges completed={entry.completed} earnedOnly />
            </details>
          ))}
          {board.pages > 1 && (
            <div className="rank-pages">
              <button type="button" disabled={board.page === 1} onClick={() => load(board.page - 1)}><ChevronLeft size={15} /> Prev</button>
              <span>{board.page} / {board.pages}</span>
              <button type="button" disabled={board.page === board.pages} onClick={() => load(board.page + 1)}>Next <ChevronRight size={15} /></button>
            </div>
          )}
        </>
      ))}
    </div>
  );
}
