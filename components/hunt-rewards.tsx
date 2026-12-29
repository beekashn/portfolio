"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Download, Sunrise } from "lucide-react";
import type { Progress } from "@/lib/hunt-terminal";
import { finishName } from "@/lib/ctf/endings";
import { drawCertificate } from "./hunt-certificate";
import "./hunt-rewards.css";

function completionDate(completedAt: string, month: "short" | "long") {
  return new Date(completedAt).toLocaleDateString("en-GB", {
    timeZone: "Asia/Kathmandu", day: "numeric", month, year: "numeric",
  });
}

export function CertificateDownload({ username, xp, completedAt }: {
  username: string;
  xp: number;
  completedAt: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [download, setDownload] = useState("");
  const [error, setError] = useState(false);
  const handle = "@" + username;
  const date = completionDate(completedAt, "long");

  useEffect(() => {
    const target = canvas.current!;
    let disposed = false;
    let url: string | undefined;
    async function prepare() {
      const ctx = target.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      await drawCertificate(ctx, { handle, xp, date });
      if (disposed) return;
      const blob = await new Promise<Blob | null>(resolve => target.toBlob(resolve, "image/png"));
      if (disposed) return;
      if (!blob) throw new Error("PNG unavailable");
      url = URL.createObjectURL(blob);
      setDownload(url);
    }
    prepare().catch(() => {
      if (!disposed) setError(true);
    });
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [handle, xp, date]);

  return (
    <>
      <canvas ref={canvas} width={1600} height={1080} role="img"
        aria-label={`Operation Lost Ping completion certificate for ${handle}. 8 missions, ${xp} XP. ${date}.`} />
      {error ? <p role="alert">Couldn’t prepare your certificate. Reopen rewards to try again.</p> : download ? (
        <div className="reward-actions">
          <a href={download} download="operation-lost-ping-certificate.png">
            <Download size={16} /> Download certificate (PNG)
          </a>
        </div>
      ) : <p role="status">Preparing certificate…</p>}
    </>
  );
}

export default function HuntRewards({ player, completedAt, sunrise, toggleTheme, back }: {
  player: Progress;
  completedAt: string;
  sunrise: boolean;
  toggleTheme: () => void;
  back: () => void;
}) {
  return (
    <div className="hunt-players hunt-rewards">
      <button type="button" onClick={back}><ChevronLeft size={15} /> Profile</button>
      <h2>Ping’s Hero</h2>
      <p>All eight memories restored on {completionDate(completedAt, "short")}.</p>
      <a className="reward-theme" href="/vault">
        {finishName(player.skin)} Ping <span>Customize in Vault ↗</span>
      </a>
      <button type="button" className="reward-theme" onClick={toggleTheme} aria-pressed={sunrise}>
        <Sunrise size={18} /> Sunrise theme <span>{sunrise ? "On" : "Off"}</span>
      </button>
      <CertificateDownload username={player.username} xp={player.xp} completedAt={completedAt} />
    </div>
  );
}

