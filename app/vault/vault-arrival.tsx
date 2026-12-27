"use client";

import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { GoldenPing } from "@/components/hunt-trace";
import { SkipForward } from "lucide-react";
import { REDUCED_MOTION } from "@/lib/gsap";
import { playRestoration } from "./restoration";
import { VaultPing } from "./vault-ping";

export function VaultArrival() {
  const golden = useContext(GoldenPing);
  const [playing, setPlaying] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const playback = useRef<ReturnType<typeof playRestoration> | null>(null);

  const finish = useCallback(() => {
    setPlaying(false);
  }, []);

  useEffect(() => {
    function restored(event: PageTransitionEvent) {
      if (event.persisted) setPlaying(true);
    }
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);

  useLayoutEffect(() => {
    const screen = dialog.current;
    if (!screen) return;
    const reduced = window.matchMedia(REDUCED_MOTION);
    if (reduced.matches) {
      const frame = requestAnimationFrame(finish);
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    screen.showModal();
    const scene = playRestoration(screen, finish, golden);
    playback.current = scene;
    reduced.addEventListener("change", finish);
    return () => {
      playback.current = null;
      scene.stop();
      reduced.removeEventListener("change", finish);
      screen.close();
    };
  }, [playing, finish, golden]);

  if (!playing) return <VaultPing />;
  return (
    <dialog ref={dialog} className="vault-cinematic" aria-label="Restoring Ping’s eight memories"
      onCancel={event => { event.preventDefault(); playback.current?.skip(); }}>
      <canvas aria-hidden="true" />
      <p role="status">Distress signal detected</p>
      <button type="button" onClick={() => playback.current?.skip()}>
        Skip <SkipForward size={17} />
      </button>
    </dialog>
  );
}
