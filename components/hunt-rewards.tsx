"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Download, Share2, Sunrise } from "lucide-react";
import { badges } from "@/lib/hunt-badges";
import type { Progress } from "@/lib/hunt-terminal";
import { profile } from "@/lib/site-data";
import { siteUrl } from "@/lib/site-url";
import { drawHomecoming } from "./mission-scene";

type Artwork = { certificate: boolean; handle: string; xp: number; date: string };

function drawReward(ctx: CanvasRenderingContext2D, { certificate, handle, xp, date }: Artwork) {
  const { width, height } = ctx.canvas;
  const dark = "#10162c", green = "#116359", mint = "#67f5cc", gold = "#ffc175";
  const stats = `8/8 missions   ·   ${xp} XP   ·   ${badges.length} badges`;
  const host = new URL(siteUrl).hostname;
  function text(value: string, x: number, y: number, size: number, color: string,
    align: CanvasTextAlign = "center", maxWidth = width - 160, font = "monospace") {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = `bold ${size}px ${font}`;
    ctx.fillText(value, x, y, maxWidth);
  }

  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, width, height);
  if (certificate) {
    ctx.fillStyle = "#fff8e8";
    ctx.fillRect(24, 24, width - 48, height - 48);
    ctx.strokeStyle = green;
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, width - 96, height - 96);
    text(">_ Operation Lost Ping", 92, 123, 36, green, "left");
    text("Pokhara, Nepal", width - 92, 123, 30, green, "right");
    text("Certificate of Completion", 800, 275, 98, dark, "center", 1380, "Georgia, serif");
    text(handle, 800, 392, 76, green, "center", 1350);
    text("Recovered all eight memories and brought Ping home.", 800, 468, 38, dark, "center", 1360, "Georgia, serif");
    text(stats, 800, 555, 37, green);
    drawHomecoming(ctx, 80, 620, 1440, 3);
    text(profile.name + "  /  " + host, 92, 992, 28, dark, "left", 860);
    text(date, width - 92, 992, 30, green, "right");
  } else {
    drawHomecoming(ctx, 0, 0, width, 3);
    text("Operation Lost Ping", 54, 378, 66, "#ffffff", "left", 782, "sans-serif");
    text("Ping’s Hero", width - 54, 376, 38, gold, "right", 290);
    text(handle || "I brought Ping home!", 54, 460, 46, mint, "left", width - 108);
    text(stats, 54, 524, 36, "#eef2ff", "left");
    text(host, 54, 594, 26, "#bac6e1", "left");
    text(date, width - 54, 594, 26, "#bac6e1", "right");
  }
}

function RewardPreview({ certificate, handle, xp, date }: Artwork) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<{ url: string; file: File; shareable: boolean }>();
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false);
  const title = certificate ? "Completion certificate" : "Achievement card";

  useEffect(() => {
    const target = canvas.current!;
    let disposed = false;
    let url: string | undefined;
    async function prepare() {
      const ctx = target.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      drawReward(ctx, { certificate, handle, xp, date });
      // Prepare the exact preview before the share click so the user gesture is still active.
      const blob = await new Promise<Blob | null>(resolve => target.toBlob(resolve, "image/png"));
      if (disposed) return;
      if (!blob) throw new Error("PNG unavailable");
      const file = new File([blob], `operation-lost-ping-${certificate ? "certificate" : "card"}.png`, { type: blob.type });
      url = URL.createObjectURL(blob);
      const shareable = !certificate && typeof navigator.share === "function" && !!navigator.canShare?.({ files: [file] });
      setImage({ url, file, shareable });
    }
    prepare().catch(() => {
      if (!disposed) setError("Couldn’t prepare this image. Reopen rewards to try again.");
    });
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [certificate, handle, xp, date]);

  async function share() {
    if (!image || sharing) return;
    setError("");
    setSharing(true);
    try {
      await navigator.share({ files: [image.file], title: "Operation Lost Ping" });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setError("Couldn’t open sharing. Download the PNG to share it manually.");
      }
    } finally {
      setSharing(false);
    }
  }

  return (
    <>
      <canvas ref={canvas} width={certificate ? 1600 : 1200} height={certificate ? 1080 : 630}
        role="img" aria-label={`${title} for Operation Lost Ping. ${handle || "Anonymous"}. 8 missions, ${xp} XP, ${badges.length} badges. ${date}.`} />
      {image ? (
        <div className="reward-actions">
          <a href={image.url} download={image.file.name} aria-label={`Download ${title} as PNG`}>
            <Download size={16} /> Download PNG
          </a>
          {image.shareable && <button type="button" onClick={share} disabled={sharing}><Share2 size={16} /> Share card</button>}
        </div>
      ) : !error && <p role="status">Preparing PNG…</p>}
      {error && <p role="alert">{error}</p>}
      {!certificate && image && !image.shareable && <small>Download the card, then attach it to your post.</small>}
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
  const [certificate, setCertificate] = useState(false);
  const [includeName, setIncludeName] = useState(false);
  const handle = certificate || includeName ? "@" + player.username : "";
  const date = new Date(completedAt).toLocaleDateString("en-GB", {
    timeZone: "Asia/Kathmandu", day: "numeric", month: "short", year: "numeric",
  });

  return (
    <div className="hunt-players hunt-rewards">
      <button type="button" onClick={back}><ChevronLeft size={15} /> Profile</button>
      <h2>Ping’s Hero</h2>
      <p>All eight memories restored on {date}.</p>
      <button type="button" className="reward-theme" onClick={toggleTheme} aria-pressed={sunrise}>
        <Sunrise size={18} /> Sunrise theme <span>{sunrise ? "On" : "Off"}</span>
      </button>
      <div className="reward-picker" role="group" aria-label="Choose artwork">
        <button type="button" aria-pressed={!certificate} onClick={() => setCertificate(false)}>Share card</button>
        <button type="button" aria-pressed={certificate} onClick={() => setCertificate(true)}>Certificate</button>
      </div>
      <RewardPreview key={JSON.stringify([certificate, handle, player.xp, date])}
        certificate={certificate} handle={handle} xp={player.xp} date={date} />
      {certificate ? <small>Your certificate includes your GitHub username.</small> : (
        <label><input type="checkbox" checked={includeName} onChange={event => setIncludeName(event.target.checked)} />
          Include @{player.username} on the card
        </label>
      )}
    </div>
  );
}
