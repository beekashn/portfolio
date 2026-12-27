"use client";

import { useEffect, useState } from "react";
import { Award, ChevronLeft, ChevronRight, Compass, History, Lock, Radio, RefreshCw, Trophy, Waves } from "lucide-react";
import { badges, type Leaderboard } from "@/lib/hunt-badges";
import type { MissionState } from "./hunt-trace";

const icons = [Waves, Radio, Compass, History, Award, Trophy];

function Badges({ completed, earnedOnly = false }: { completed: number; earnedOnly?: boolean }) {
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

export function HuntPlayers({ view, progress, signIn, openProfile, changeVisibility, saving }: {
  view: "profile" | "leaderboard";
  progress: MissionState;
  signIn: () => void;
  openProfile: () => void;
  changeVisibility: () => void;
  saving: boolean;
}) {
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [board, setBoard] = useState<Leaderboard | "error">();
  const player = progress && progress !== "error" ? progress : null;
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

  if (view === "profile") {
    return (
      <div className="hunt-players">
        <h2>Player profile</h2>
        {progress === undefined ? <p role="status">Loading profile…</p>
          : progress === "error" ? <p role="alert">Couldn’t load your account. Run hunt status to retry.</p>
          : !player ? (
            <>
              <p>Sign in to see your badges and control leaderboard visibility.</p>
              <button type="button" onClick={signIn}>Continue with GitHub <ChevronRight size={15} /></button>
            </>
          ) : (
            <>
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
              <div className="player-privacy">
                <p id="hunt-visibility">{player.listed
                  ? "Anyone can see your GitHub username, rank, XP, solve count and badges. Leaving keeps your progress."
                  : "Joining shares your GitHub username, rank, XP, solve count and badges publicly. You can leave anytime."}</p>
                <button type="button" aria-describedby="hunt-visibility" disabled={saving} onClick={changeVisibility}>
                  {saving ? "Saving…" : player.listed ? "Leave leaderboard" : "Join leaderboard"}
                </button>
              </div>
              <Badges completed={player.completed} />
            </>
          )}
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
              : <button type="button" onClick={openProfile}>{player ? "Manage visibility" : "How to join"} <ChevronRight size={15} /></button>}
          </div>
          {board.total === 0 && <p>No one has joined yet. Be the first to share your progress.</p>}
          {board.entries.map((entry, index) => (
            <details className="rank-entry" key={index} data-mine={entry.mine}>
              <summary>
                <span>#{entry.rank}</span>
                <span><strong>@{entry.username}</strong>{entry.mine && " (you)"}<small>{entry.completed} solved</small></span>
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
