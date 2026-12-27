"use client";

import { Mail, X } from "lucide-react";
import { useRef, type ReactNode } from "react";

export function LetterButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} aria-haspopup="dialog" aria-controls="letter"
      onClick={() => document.querySelector<HTMLDialogElement>("dialog#letter")?.showModal()}>
      <Mail size={18} aria-hidden="true" /> Letter from Bikash
    </button>
  );
}

export function VaultLetter({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);

  async function close() {
    const letter = dialog.current;
    if (!letter?.open || closing.current) return;
    closing.current = true;

    // Reverse from the current frame, even if the player dismisses the letter mid-reveal.
    const tracks = letter.getAnimations({ subtree: true }).filter(animation =>
      animation instanceof CSSAnimation && animation.animationName.startsWith("vault-") && animation.currentTime
    );
    for (const track of tracks) {
      track.playbackRate = -1.8;
      track.play();
    }
    await Promise.allSettled(tracks.map(track => track.finished));
    letter.close();
    closing.current = false;
  }

  return (
    <dialog ref={dialog} id="letter" className="vault-letter-popup" aria-label="A letter from Bikash"
      onCancel={event => {
        event.preventDefault();
        void close();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) void close();
      }}>
      <button type="button" className="vault-close" aria-label="Close letter" onClick={close}>
        <X size={20} />
      </button>
      <div className="vault-post">{children}</div>
    </dialog>
  );
}
