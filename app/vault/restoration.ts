import { planets } from "./planets";
import { pingSheet } from "@/lib/ping-sheets";

const turn = Math.PI * 2;
const wake = 6.1;
const restored = wake + .4;
const departure = 7.95;
const duration = 9.9;

function fade(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

function ring(ctx: CanvasRenderingContext2D, rx: number, ry: number, color: string, opacity: number) {
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, turn);
  ctx.stroke();
}

function glow(ctx: CanvasRenderingContext2D, radius: number, color: string, opacity: number) {
  ctx.globalAlpha = opacity;
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, color + "00");
  ctx.fillStyle = light;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
}

function drawMemories(ctx: CanvasRenderingContext2D, time: number, rx: number, ry: number, dark: boolean) {
  ctx.save();
  ctx.rotate(-.14);
  const visible = fade(time - 1) * (1 - fade(time - 4.3));
  const track = dark ? "#ffe4bf" : "#485875";
  ring(ctx, rx, ry, track, visible * .28);
  ring(ctx, rx * .96, ry * .96, track, visible * .1);
  let recovered = 0;
  planets.forEach(([, , diameter, color], index) => {
    const appear = fade((time - 1.1 - index * .26) / .48);
    if (!appear) return;
    const arrival = wake - (planets.length - 1 - index) * .23;
    if (time >= arrival) {
      recovered++;
      const pulse = fade((time - arrival) / .48);
      if (pulse < 1) {
        const radius = ry * (.4 + pulse * .5);
        ring(ctx, radius, radius, color, 1 - pulse);
      }
      return;
    }

    // Each tail follows the same shrinking ellipse as its planet, slightly behind it.
    const path = (t: number) => {
      const fall = fade(1 + (t - arrival) / 1.6);
      const angle = turn * index / planets.length + t * .33 + fall * 2.3;
      return { x: rx * (1 - fall) * Math.cos(angle), y: ry * (1 - fall) * Math.sin(angle), fall };
    };
    const { x, y, fall } = path(time);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    for (let j = 0; j < 20; j++) {
      const a = path(time - j * .024), b = path(time - (j + 1) * .024);
      ctx.globalAlpha = appear * (1 - j / 20) * (.38 + fall * .6);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.translate(x, y);
    const r = (diameter + 2) * Math.min(3.5, ry / 61) * appear * (1 - .8 * fall);
    glow(ctx, r * 3.4, color, .42);
    const sphere = ctx.createRadialGradient(-r * .4, -r * .5, 0, 0, 0, r);
    sphere.addColorStop(0, "#fff2df");
    sphere.addColorStop(.55, color);
    sphere.addColorStop(1, "#15203e");
    ctx.globalAlpha = 1;
    ctx.fillStyle = sphere;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, turn);
    ctx.fill();
    if (index === 5) {
      ctx.rotate(-.35);
      ring(ctx, r * 1.75, r * .28, dark ? "#ffda9d" : "#996226", 1);
    }
    ctx.restore();
  });
  ctx.restore();
  return recovered;
}

export function playRestoration(dialog: HTMLDialogElement, finish: () => void, skin: string) {
  const canvas = dialog.querySelector("canvas")!;
  const caption = dialog.querySelector("p")!;
  const vault = dialog.closest<HTMLElement>(".vault")!;
  const orbit = vault.querySelector<HTMLElement>(".vault-orbit")!;
  const horizon = orbit.querySelector<HTMLElement>(".vault-horizon")!;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const frame = requestAnimationFrame(finish);
    return { stop: () => cancelAnimationFrame(frame), skip: finish };
  }
  const atlas = new Image();
  atlas.src = pingSheet("guide@2x", skin);
  const fallback = new Image();
  fallback.src = pingSheet("wave", skin);
  const stars = Array.from({ length: 210 }, () => ({
    x: Math.random() - .5, y: Math.random() - .4, depth: Math.random(),
  }));
  let frame = 0, previous = 0, time = 0;
  let skipAt = Infinity;

  const draw = (now: number) => {
    if (previous) time += Math.min(.1, (now - previous) / 1000);
    previous = now;
    const skip = fade((time - skipAt) / .6);
    if (time >= duration || skip === 1) return finish();
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    const ry = Math.min(w * .33, h * .21), rx = Math.min(w * .4, ry * 2.25);
    const awake = fade((time - wake + .12) / .58);
    const rise = fade((time - wake) / 1.8);
    const burst = fade((time - wake) / .98);
    const landing = Math.max(skip, fade((time - departure) / (duration - departure)));
    const flight = fade((time - departure) / 1.08);
    // Move the actual Vault planet into place, including on short screens where the hero is taller.
    const restingTop = orbit.offsetTop + horizon.offsetTop;
    const lift = (h * (1.16 - .43 * rise) - restingTop) * (1 - landing);
    horizon.style.setProperty("--lift", `${lift}px`);
    vault.style.setProperty("--landing", String(landing));
    canvas.style.opacity = String(fade(time / .45) * (1 - skip));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.translate(w / 2, h * .4);
    const dark = document.documentElement.classList.contains("dark");
    ctx.fillStyle = dark ? "#ffebd3" : "#96502b";
    const starlight = 1 - fade(landing / .76);
    for (const star of stars) {
      const zoom = 1 + (time * .014 + burst * .65) * star.depth;
      const size = .65 + star.depth ** 3 * 1.8;
      ctx.globalAlpha = starlight * (.56 + Math.sin(time * 2.5 + star.x * 93) * .32);
      ctx.fillRect(star.x * w * zoom, star.y * h * zoom, size, size);
    }
    glow(ctx, ry * 2.2, "#ff853f", (.06 + .18 * awake) * starlight);
    if (time < 3) {
      const pulse = time % 1;
      const r = ry * (.25 + pulse * 1.3);
      ring(ctx, r, r, dark ? "#ffab73" : "#ba501d", (1 - pulse) * fade(3 - time));
    }
    const recovered = drawMemories(ctx, time, rx, ry, dark);
    if (burst > 0 && burst < 1) {
      const r = ry * (.3 + 2.5 * burst);
      ring(ctx, r, r, dark ? "#ffddb6" : "#cf6a31", 1 - burst);
      glow(ctx, r, "#ffb776", .9 * (1 - burst));
    }
    ctx.save();
    // Ping banks out through the same edge the interactive guide peeks around.
    const bank = Math.sin(flight * Math.PI);
    ctx.translate((w / 2 + 124) * flight, ry * (.04 * Math.sin(time * 3) - .1 * awake - .72 * bank));
    ctx.rotate(-.2 * (1 - awake) + .32 * bank);
    const size = Math.min(210, ry * (.78 + .46 * awake)) * (1 - flight * .56);
    glow(ctx, size, skin === "golden" ? "#ffd162" : "#ff9e59", .24 + .36 * awake);
    ctx.globalAlpha = fade((time - .4) / .8) * (.3 + recovered * .035 + .42 * awake);
    if (atlas.complete && atlas.naturalWidth) {
      // The guide atlas holds closed eyes on row 7 and the 36-frame wave on rows 10–13.
      const wave = Math.floor((time - wake - .48) * 22);
      const pose = awake < .45 ? 7 * 9 + 4 : wave >= 0 && wave < 36 ? 90 + wave : 2 * 9 + 4;
      const sw = atlas.naturalWidth / 9, sh = atlas.naturalHeight / 20;
      ctx.drawImage(atlas, pose % 9 * sw, Math.floor(pose / 9) * sh, sw, sh, -size / 2, -size / 2, size, size);
    } else if (fallback.complete && fallback.naturalWidth) {
      ctx.drawImage(fallback, -size / 2, -size / 2, size, size);
    }
    ctx.restore();

    const line = time < 1.8 ? "Distress signal detected" : time < restored
      ? `Restoring memories · ${recovered} / ${planets.length}` : "Memory restoration complete.";
    if (caption.textContent !== line) caption.textContent = line;
    const textAlpha = time < 1.8 ? fade(time / .45) * fade((1.8 - time) * 4)
      : time < restored ? fade((time - 1.8) * 4) * fade((restored - time) * 6) : fade((time - restored) * 3);
    caption.style.opacity = String(textAlpha * (1 - fade(landing / .22)));
    caption.style.transform = `translateY(${-rise * 9 - landing * 8}dvh)`;
    frame = requestAnimationFrame(draw);
  };

  frame = requestAnimationFrame(draw);
  return {
    skip() {
      if (skipAt === Infinity) skipAt = time;
    },
    stop() {
      cancelAnimationFrame(frame);
      vault.style.removeProperty("--landing");
      horizon.style.removeProperty("--lift");
    },
  };
}
