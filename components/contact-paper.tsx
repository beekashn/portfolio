"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { gsap, REDUCED_MOTION } from "@/lib/gsap";

export type PaperPhase = "plane" | "opening" | "writing" | "closing" | "delivering" | "success";

function ramp(t: number, start: number, end: number) {
  const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

type Point = [number, number, number];
const sin = (degrees: number) => Math.sin(degrees * Math.PI / 180);
const cos = (degrees: number) => Math.cos(degrees * Math.PI / 180);

// The creases radiate from the nose to the edge of each half-sheet.
const outline = [0, 9, 22.5, 36, 45, 54, 67.5, 81, 90].map((angle) => {
  const radius = Math.min(536 / cos(angle), 222 / sin(angle));
  return [radius * cos(angle), radius * sin(angle)];
});

function hinge([x, y, z]: Point, axis: number, angle: number): Point {
  const along = x * cos(axis) + y * sin(axis);
  const across = y * cos(axis) - x * sin(axis);
  const width = across * cos(angle) - z * sin(angle);
  return [
    along * cos(axis) - width * sin(axis),
    along * sin(axis) + width * cos(axis),
    across * sin(angle) + z * cos(angle),
  ];
}

// Free creases rebound slightly. Folds pressed against another layer stop at contact.
function foldAngle(t: number, start: number, end: number, degrees: number, closing: boolean) {
  const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
  const elapsed = closing ? 1 - x : x;
  const time = 5 * elapsed ** 1.35;
  const spring = closing && degrees === 180
    ? 1 + time
    : Math.cos(1.15 * time) + Math.sin(1.15 * time) / 1.15;
  const remaining = spring * Math.exp(-time) * (1 - ramp(elapsed, 0.72, 1));
  return degrees * (closing ? 1 - remaining : remaining);
}

// Project around the midpoint of the spine so a moving wing never shifts the pivot.
function project([x, y, z]: Point, scale: number): string {
  const zoom = scale / (1 - z / 6400);
  return `${(x * zoom).toFixed(2)},${(y * zoom).toFixed(2)}`;
}

function shade([ax, ay, az]: Point, [bx, by, bz]: Point) {
  const nx = ay * bz - az * by;
  const ny = az * bx - ax * bz;
  const nz = ax * by - ay * bx;
  const light = Math.sign(nz) * (-0.42 * nx - 0.54 * ny + 0.73 * nz) / Math.hypot(nx, ny, nz);
  return Math.max(0, 0.73 - light) * 0.34;
}

function planePose(t: number, closing: boolean) {
  const tilt = 1 - ramp(t, 0.03, 0.78);
  const travel = ramp(t, 0, 0.86);
  const lift = 4 * travel * (1 - travel);
  const scale = 1 + 0.28 * (1 - ramp(t, 0.01, 0.47));
  const crease = 1 - ramp(t, 0.1, 0.49);
  const yaw = 44 * tilt;
  const pitch = 39 * tilt + 4 * lift;
  const bank = 12 * tilt - 9 * lift;

  function camera([x, y, z]: Point): Point {
    const horizontal = (x - 268) * cos(yaw) - z * sin(yaw);
    return [
      -horizontal * cos(pitch) + y * sin(pitch),
      horizontal * sin(pitch) + y * cos(pitch),
      (x - 268) * sin(yaw) + z * cos(yaw),
    ];
  }

  const nose = camera([0, 0, 0]);
  const origin = project(nose, scale);

  function side(sign: number) {
    // Each inner fold stays locked until the layer above it has cleared.
    const lag = sign === 1 ? 0.035 : 0;
    const wings = foldAngle(t, 0.025 + lag, 0.36 + lag, 83, closing);
    const spine = foldAngle(t, 0.12, 0.5, 83, closing);
    const fold = foldAngle(t, 0.36 + lag, 0.64 + lag, 180, closing);
    const tips = foldAngle(t, 0.64 + lag, 0.92 + lag, 180, closing);
    return outline.map(([u, v], i): Point => {
      let p: Point = [u, v * sign, 0];
      if (i > 4) p = hinge(p, 45 * sign, -tips * sign);
      if (i > 2 && i < 6) p = hinge(p, 22.5 * sign, -fold * sign);
      if (i === 2 || i === 6) p = hinge(p, 9 * sign, -wings * sign);
      return camera(hinge(p, 0, spine * sign + bank));
    });
  }

  const left = side(-1);
  const right = side(1);
  function relative([x, y, z]: Point): Point {
    return [x - nose[0], y - nose[1], z - nose[2]];
  }

  if (process.env.NODE_ENV !== "production") {
    console.assert([left, right].every(points => points.every((p, i) =>
      Math.abs(Math.hypot(...relative(p)) - Math.hypot(...outline[i])) < 0.001
    )), "Folding must preserve distances from the nose.");
    if (t === 1) console.assert(left.concat(right).every(p => p[2] === 0), "The unfolded sheet must lie flat.");
  }

  // Paint rear facets first as the wings rotate past each other.
  const sides = [left, right];
  const faces = sides.flatMap((points, side) => {
    const projected = points.map(p => project(p, scale));
    const vectors = points.map(relative);
    return points.slice(1).map((b, i) => ({
      depth: (points[i][2] + b[2]) / 3 - (i >= 4 ? 2 : 0) - (i > 1 ? 2 : 0),
      vertices: `${origin} ${projected[i]} ${projected[i + 1]}`,
      shadow: shade(vectors[i], vectors[i + 1]),
      spine: i === 0 ? side : null,
    }));
  }).sort((a, b) => a.depth - b.depth);

  const ridges = crease === 0 ? [] : sides.flatMap(([, ridge, corner], i) => {
    const edge = `M${origin}L${project(ridge, scale)}`;
    const band = (width: number) => {
      const point = ridge.map((v, j) => v + (corner[j] - v) * width) as Point;
      return `${edge}L${project(point, scale)}Z`;
    };
    return [band(i ? 0.34 : 0.18), band(0.045), edge];
  });
  return {
    faces, ridges, crease,
    transform: `translate(${340 + 68 * tilt - 12 * lift} ${255 - 50 * tilt - 24 * lift})`,
    outline: 0.72 - 0.64 * ramp(t, 0.15, 0.88),
  };
}

const resting = planePose(0, false);

// Keep the SVG nodes in paint order. GSAP updates their points without a React render per frame.
function animatePlane(stage: HTMLDivElement, closing: boolean) {
  const plane = stage.querySelector<SVGGElement>(".contact-unfold")!;
  const guides = plane.querySelector(".plane-guides")!;
  const body = plane.querySelector(".plane-body")!;
  const paper = body.querySelectorAll(".plane-face");
  const shadows = body.querySelectorAll(".plane-shade");
  const spines = body.querySelectorAll(".plane-spine");
  const creases = body.querySelector(".plane-creases")!;
  const paths = creases.querySelectorAll("path");
  return (progress: number) => {
    const t = closing ? 1 - progress : progress;
    const pose = planePose(t, closing);
    body.setAttribute("transform", pose.transform);
    body.setAttribute("stroke-opacity", String(pose.outline));
    guides.setAttribute("opacity", String(1 - ramp(t, 0, 0.2)));
    creases.setAttribute("opacity", String(pose.crease));
    pose.ridges.forEach((d, i) => paths[i].setAttribute("d", d));
    pose.faces.forEach(({ vertices, shadow, spine }, i) => {
      paper[i].setAttribute("points", vertices);
      shadows[i].setAttribute("points", vertices);
      shadows[i].setAttribute("opacity", String(shadow));
      if (spine !== null && pose.crease) spines[spine].setAttribute("points", vertices);
    });
    plane.style.opacity = String(1 - ramp(t, 0.92, 0.99));
    plane.style.setProperty("--spread", String(ramp(t, 0.7, 0.93)));
    stage.style.setProperty("--sheet-opacity", String(closing ? ramp(t, 0.9, 1) : ramp(t, 0.84, 0.985)));
  };
}

function Plane() {
  return (
    <g className="contact-unfold">
      <g className="plane-guides">
        <path d="M79 69h24m-12-12v24M538 395h24m-12-12v24" stroke="currentColor" />
        <g fill="none" stroke="#8396af" strokeWidth="1.1">
          <path d="M81 185h30M81 365H211M106 185l-15-52M594 55l-15-52M594 55V0m0 55h60" />
          <path markerStart="url(#paper-dim)" markerEnd="url(#paper-dim)" d="M91 187V363" />
          <path markerStart="url(#paper-dim)" markerEnd="url(#paper-dim)" d="M96 148L584 18" />
          <path d="M598 10a46 46 0 0 1 41 41" stroke="var(--signal)" strokeWidth="1.5"
            markerStart="url(#paper-angle)" markerEnd="url(#paper-angle)" />
          <g className="contact-trail" stroke="var(--signal)" strokeDasharray="8 7" strokeWidth="1.6">
            <path className="contact-route" d="M211 365c-9 101-139 90-106 38c29-45 112 38-4 57C-56 489-137 339-298 365" />
            <path className="contact-loop" d="M211 365c-8 112-142 97-106 43c31-42 117 41-8 78q-37 12-97 0" />
          </g>
        </g>
        <g fontSize="23" fontFamily="Georgia,serif" fontStyle="italic" stroke="none" fill="currentColor">
          <text x="63" y="282">A</text>
          <text x="329" y="67">B</text>
          <text fill="var(--signal)" x="630" y="17">θ</text>
        </g>
      </g>
      <g className="plane-body" transform={resting.transform} strokeOpacity={resting.outline} strokeWidth="1.1">
        {resting.faces.map(({ vertices, shadow }, i) => (
          <g key={i}>
            <polygon className="plane-face" points={vertices} fill="url(#plane-paper)" />
            <polygon className="plane-shade" points={vertices} fill="#34455e" stroke="none" opacity={shadow} />
          </g>
        ))}
        <g className="plane-creases" stroke="none" fill="#263954">
          <polygon className="plane-spine" points={resting.faces.find(face => face.spine === 0)?.vertices}
            fill="var(--paper-orange)" />
          <polygon className="plane-spine" points={resting.faces.find(face => face.spine === 1)?.vertices}
            fill="url(#plane-spine)" />
          {resting.ridges.map((d, i) => i % 3 === 2
            ? <path key={i} d={d} stroke="#fff" strokeWidth="1.6" />
            : <path key={i} d={d} opacity={i % 3 ? 0.16 : i ? 0.13 : 0.065} />
          )}
        </g>
      </g>
    </g>
  );
}

function Mailbox() {
  return (
    <g className="delivery-mailbox">
      <g stroke="#8396af" strokeWidth="1" fill="none">
        <path d="M361 402H655M377 113H520M392 94V420M628 127V420" strokeDasharray="4 5" />
        <path d="M371 113V402" markerStart="url(#paper-dim)" markerEnd="url(#paper-dim)" />
        <path d="M344 113H393M344 402H393" />
      </g>
      <g>
        <path d="M479 318H507V402H479Z" fill="url(#paper-wing)" />
        <path d="M507 318L534 306V390L507 402Z" fill="url(#paper-hatch)" />
        <path d="M393 328H577L628 305V186A86 86 0 0 0 542 100L485 113Z" fill="url(#paper-hatch)" />
        <path d="M393 328V205a92 92 0 0 1 184 0V328Z" fill="url(#paper-wing)" />
        <path d="M404 318V205a81 81 0 0 1 162 0V318Z" fill="#fffefa" strokeWidth="1.2" />
        <path d="M393 328H577L628 305V317L577 340H393Z" fill="var(--paper-orange)" />
        <path d="M577 328V340M485 113L542 100" />
        <path d="M419 207H551V227H419Z" fill="#15243d" />
        <path d="M419 227L410 236H542L551 227Z" fill="url(#paper-hatch)" />
        <path d="M462 256H508V285H462ZM462 256L485 273L508 256" fill="none" />
        <path d="M463 284L478 269M507 284L492 269" strokeWidth="1" />
        <g className="delivery-flag" style={{ transformOrigin: "588px 174px" }}>
          <path d="M584 174V109L624 99V133L592 141V174Z" fill="var(--paper-orange)" />
          <path d="M592 141V107" strokeWidth="1" />
        </g>
        <circle cx="588" cy="174" r="8" fill="#fffefa" />
        <circle cx="588" cy="174" r="2.5" fill="#15243d" />
      </g>
      <g textAnchor="middle" fontFamily="var(--font-code)" stroke="none" fontSize="14" letterSpacing="2">
        <text x="485" y="307" fill="#15243d">PKR</text>
        <text x="504" y="436" fill="var(--subtle)">28.2° N · 83.9° E</text>
      </g>
    </g>
  );
}

function Delivery() {
  return (
    <>
      <Mailbox />
      <path className="delivery-trail" d="M71 346C183 393 175 295 129 324S93 401 180 280Q332.5 32.5 485 217"
        fill="none" stroke="var(--signal)" strokeDasharray="8 7" />
      <g className="delivery-envelope">
        <g className="delivery-pocket">
          <path d="M-122-74H122V74H-122Z" fill="url(#paper-hatch)" />
          <g transform="translate(0 -74)">
            <path className="delivery-back" d="M-122 0H122L0 98Z" fill="url(#paper-fold)" />
          </g>
        </g>
        <g className="delivery-letter">
          <rect x="-102" y="-84" width="204" height="168" rx="2" fill="#fafbfc" stroke="#bcc8d7" />
          <path d="M-83-51H-21M-83-28H79M-83-6H79M-83 16H43" stroke="#8192a9" />
        </g>
        <g className="delivery-front">
          <path d="M-122-74L0 15L122-74V74H-122Z" fill="url(#paper-fold)" />
          <path d="M-122 74L0-15L122 74Z" fill="url(#paper-wing)" />
          <g transform="translate(0 -74)">
            <g className="delivery-flap">
              <path d="M-122 0H122L0 103Z" fill="url(#paper-hatch)" />
              <path d="M-122 0H122L0 94Z" fill="#fffefa" />
            </g>
          </g>
          <g transform="translate(0 16)">
            <g className="delivery-seal">
              <circle r="21" fill="var(--paper-orange)" />
              <path d="M-12-2L11-10L4 12L-1 4L11-10L-6 2Z" stroke="white" fill="none" />
            </g>
          </g>
        </g>
      </g>
    </>
  );
}

// Animate the mounted layers on one browser timeline. The flight follows the dashed quadratic arc.
function animateDelivery(stage: HTMLDivElement, finish: () => void) {
  const animations: Animation[] = [];
  const play = (selector: string, frames: Keyframe[] | PropertyIndexedKeyframes, delay: number, duration: number) => {
    const animation = stage.querySelector(selector)!.animate(frames, {
      delay, duration, fill: "both", easing: "ease-in-out",
    });
    animations.push(animation);
    return animation;
  };

  const note = stage.querySelector("form")!;
  // Match the real sheet to the insert at (180, 133) in the 680 × 510 drawing.
  const unit = stage.clientWidth / 680;
  const packed = `translate(${-160 * unit}px, ${-122 * unit}px) scale(${204 * unit / note.offsetWidth}, ${168 * unit / note.offsetHeight})`;
  play(".contact-note", [
    { opacity: 1 },
    { transform: packed, opacity: 1, offset: .85 },
    { transform: packed, opacity: 0 },
  ], 100, 560);
  play(".delivery-pocket", { opacity: [0, 1] }, 340, 260);
  play(".delivery-front", { opacity: [0, 1] }, 340, 260);
  play(".delivery-letter", { opacity: [0, 1] }, 410, 110);
  play(".delivery-letter", { transform: ["translateY(-147px) scale(1)", "translateY(0) scale(.77)"] }, 650, 530);
  play(".delivery-back", { transform: ["scaleY(-1)", "scaleY(0)"] }, 1160, 220);
  play(".delivery-flap", { transform: ["scaleY(0)", "scaleY(1)"] }, 1380, 220);
  play(".delivery-seal", { transform: ["scale(0)", "scale(1.1)", "scale(1)"] }, 1540, 240);

  play(".delivery-mailbox", { opacity: [0, 1], transform: ["translateY(24px)", "translateY(0)"] }, 830, 620);
  play(".delivery-trail", { opacity: [0, 1, 1, 0], strokeDashoffset: [0, -150] }, 1630, 1440);
  const flight = Array.from({ length: 25 }, (_, index) => {
    const t = index / 24;
    const x = 180 + 305 * t;
    const y = 280 - 63 * t - 432 * t * (1 - t);
    const scale = 1 - .56 * t;
    const height = scale * (1 - .8 * ramp(t, .81, 1));
    return { transform: `translate(${x}px, ${y}px) rotate(${-15 * sin(360 * t)}deg) scale(${scale}, ${height})` };
  });
  play(".delivery-envelope", flight, 1840, 1100);
  play(".delivery-envelope", { opacity: [1, 0] }, 2920, 110);
  play(".delivery-flag", { transform: ["rotate(90deg)", "rotate(0deg)"] }, 2980, 380);
  play(".contact-drawing", { opacity: [1, 0] }, 3680, 200).onfinish = finish;

  return () => animations.forEach(animation => animation.cancel());
}

type ContactPaperProps = {
  phase: PaperPhase;
  onFinish: (phase: PaperPhase) => void;
  onOpen: () => void;
  children: ReactNode;
};

export function ContactPaper({ phase, onFinish, onOpen, children }: ContactPaperProps) {
  const stageRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (phase !== "opening" && phase !== "closing" && phase !== "delivering") return;
    const next = phase === "opening" ? "writing" : phase === "closing" ? "plane" : "success";
    if (window.matchMedia(REDUCED_MOTION).matches) {
      onFinish(next);
      return;
    }
    const stage = stageRef.current;
    if (!stage) return;
    if (phase === "delivering") return animateDelivery(stage, () => onFinish(next));

    // Match the flat drawing to the actual form without reading layout on every frame.
    const note = stage.querySelector("form");
    if (stage.clientWidth && note) {
      const units = 680 / stage.clientWidth;
      stage.style.setProperty("--flat-x", String(note.offsetWidth * units / 536));
      stage.style.setProperty("--flat-y", String(note.offsetHeight * units / 444));
    }
    const update = animatePlane(stage, phase === "closing");
    update(0);
    const clock = { t: 0 };
    const tween = gsap.to(clock, {
      t: 1,
      duration: phase === "opening" ? 2.05 : 1.75,
      ease: "none",
      onUpdate: () => update(clock.t),
      onComplete: () => onFinish(next),
    });
    // Reverting the clock replays frame zero over the next phase's visible form or plane.
    return () => { tween.kill(); };
  }, [phase, onFinish]);

  const opacity = phase === "writing" || phase === "closing" || phase === "delivering" ? 1 : 0;

  return (
    <div ref={stageRef} className="contact-stage" data-phase={phase} style={{
      "--sheet-opacity": opacity,
    } as CSSProperties}>
      <svg className="contact-drawing" viewBox="0 0 680 510" aria-hidden="true"
        stroke="#15243d" strokeWidth="1.6" strokeLinejoin="round" fill="none">
        <defs>
          <linearGradient id="plane-paper" gradientUnits="userSpaceOnUse" x1="-340" y1="-255" x2="272" y2="-76">
            <stop stopColor="#e9ebee" /><stop offset=".16" stopColor="#fdfdfd" />
            <stop offset=".73" stopColor="#fafbfc" /><stop offset="1" stopColor="#f0f1f3" />
          </linearGradient>
          <linearGradient id="plane-spine" x1="0" y1="0" x2="1" y2="1">
            <stop offset=".4" stopColor="#34455e" stopOpacity=".12" />
            <stop offset=".49" stopColor="#34455e" stopOpacity=".57" />
            <stop offset=".53" stopColor="#34455e" stopOpacity=".32" />
            <stop offset=".62" stopColor="#34455e" stopOpacity=".08" />
          </linearGradient>
          <linearGradient id="paper-wing" x2=".33" y2="1">
            <stop stopColor="#fff" /><stop offset="1" stopColor="#eef2f8" />
          </linearGradient>
          <linearGradient id="paper-fold" x2=".96" y2=".2">
            <stop stopColor="#e9eef5" /><stop offset=".65" stopColor="#fff" /><stop offset="1" stopColor="#f6f8fd" />
          </linearGradient>
          <pattern id="paper-hatch" patternUnits="userSpaceOnUse" width="3.65" height="3.65" patternTransform="rotate(-35)">
            <rect width="4" height="4" stroke="none" fill="#e6ecf4" />
            <path stroke="#5e7b9c" strokeWidth=".85" d="M1 0v4" />
          </pattern>
          <marker id="paper-dim" viewBox="0 0 12 8" refX="11" refY="4" markerWidth="11" markerHeight="8" orient="auto-start-reverse">
            <path d="M0 0L12 4L0 8L3 4Z" stroke="none" fill="#788ba8" />
          </marker>
          <marker id="paper-angle" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="8" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0L10 4L0 8Z" stroke="none" fill="var(--signal)" />
          </marker>
        </defs>
        {phase === "delivering" && <Delivery />}
        {(phase === "plane" || phase === "opening" || phase === "closing") && <Plane />}
      </svg>
      {phase === "plane" && (
        <button type="button" className="contact-plane" aria-label="Unfold the plane to write a message" onClick={onOpen} />
      )}
      {children}
    </div>
  );
}
