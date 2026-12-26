"use client";

import { createContext, useContext, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { konami } from "@/lib/ping";

type Signal = "listening" | "retry" | { matched: number } | null;

export const MorseGuide = createContext<[Signal, (signal: Signal) => void]>([null, () => {}]);

export function MorseGuideProvider({ children }: { children: ReactNode }) {
  const state = useState<Signal>(null);
  return <MorseGuide value={state}>{children}</MorseGuide>;
}

const letters = ["-...", "..", "-.-", ".-", "...", "...."];

function MorseMarks() {
  return letters.map((letter, index) => (
    <span key={letter} aria-hidden="true">
      {Array.from(letter, (mark, i) => (
        <span key={i} className={mark === "-" ? "morse-mark dash" : "morse-mark"}
          style={{ animationDelay: `${420 + index * 180 + i * 38}ms` }} />
      ))}
    </span>
  ));
}

function overPing(x: number, y: number) {
  const targets = document.querySelectorAll<HTMLElement>('.ping-guide, [aria-label="Show Ping"]');
  for (const target of targets) {
    const box = target.getBoundingClientRect();
    if (box.width && x >= box.left - 10 && x <= box.right + 10 && y >= box.top - 10 && y <= box.bottom + 10) return true;
  }
  return false;
}

export function MorseTrigger() {
  const [signal, setSignal] = useContext(MorseGuide);
  const token = useRef<HTMLSpanElement>(null);
  const drag = useRef({ x: 0, y: 0, moved: false });

  function move(event: PointerEvent<HTMLButtonElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const { clientX: x, clientY: y } = event;
    const chip = token.current!;
    if (!drag.current.moved) {
      if (Math.hypot(x - drag.current.x, y - drag.current.y) < 6) return;
      drag.current.moved = true;
      document.querySelector<HTMLElement>("#ping-tip:popover-open")?.hidePopover();
      chip.showPopover();
    }
    chip.style.left = x + "px";
    chip.style.top = y + "px";
    chip.toggleAttribute("data-over", overPing(x, y));
  }

  return (
    <span className="hero-morse">
      <MorseMarks />
      <button type="button" className="morse-trigger" data-no-click-spark
        title="Drag the Morse code to Ping or tap to decode"
        aria-expanded={!!signal} aria-controls="ping-tip"
        aria-label={signal ? "Close Ping’s decoder" : "Drag the Morse code to Ping or press to decode"}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          drag.current = { x: event.clientX, y: event.clientY, moved: false };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={event => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId) || !drag.current.moved) return;
          if (overPing(event.clientX, event.clientY)) setSignal("listening");
        }}
        onLostPointerCapture={() => token.current?.hidePopover()}
        onClick={event => {
          if (!event.detail || !drag.current.moved) setSignal(signal ? null : "listening");
        }} />
      <span className="morse-carry" popover="manual" ref={token} aria-hidden="true"><MorseMarks /></span>
    </span>
  );
}

const word = "DECODE";
const arrows = new Map([["↑", ArrowUp], ["↓", ArrowDown], ["←", ArrowLeft], ["→", ArrowRight]]);

export function MorseDecoder() {
  const [signal, setSignal] = useContext(MorseGuide);
  const decoded = signal !== null && typeof signal === "object";

  function readSignal(field: HTMLInputElement) {
    if (field.value.length !== word.length) return;
    if (field.value.toUpperCase() !== word) {
      field.select();
      setSignal("retry");
      return;
    }
    setSignal({ matched: 0 });
    // The arcade shortcut ignores keystrokes in text fields.
    field.blur();
  }

  return (
    <div id="morse-decoder" className="morse-bubble">
      <div aria-live="polite" aria-atomic="true">
        {decoded ? (
          <>
            <p>Ever heard of the Konami Code? I wonder what it does here… Let’s find out!</p>
            <div className="morse-keys" role="img" aria-label="Up, up, down, down, left, right, left, right, B, A">
              {[...konami.toUpperCase()].map((key, index) => {
                const Arrow = arrows.get(key);
                return <kbd key={index} data-matched={index < signal.matched || undefined}>
                  {Arrow ? <Arrow aria-hidden="true" /> : key}
                </kbd>;
              })}
            </div>
            <small>Or tap me 7 times quickly.</small>
          </>
        ) : (
          <p id="morse-prompt">{signal === "retry" ? <>Try again. Type <strong>{word}</strong>.</> :
            <>Type <strong>{word}</strong> to reveal my secret.</>}</p>
        )}
      </div>
      {!decoded && (
        <input aria-labelledby="morse-prompt" autoComplete="off" autoCapitalize="none" spellCheck={false}
          maxLength={word.length} placeholder="· · · · · ·" onChange={event => readSignal(event.currentTarget)} />
      )}
    </div>
  );
}
