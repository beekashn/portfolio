import { bossHealth, bossLevel, bossPhase, bossX, runnerX, type Item } from "./runner-levels";
import { createLandscape } from "./runner-scenery";
import { skins } from "./runner-progress";

export type Burst = { x: number; y: number; age: number; color: string; landing: boolean };

type Frame = {
  playerX: number; shielded: boolean; magnetTime: number;
  distance: number; elevation: number; items: Item[]; bursts: Burst[]; hurt: number; reveal: number;
  index: number; elapsed: number; hp: number; flash: number; nextShot: number;
  previous: number; skin: number; velocity: number; dashing: boolean;
  barrier: number; reboot: boolean; shock: number;
  shots: { age: number; x: number; y: number; damage: number }[];
};

const ink = "#0a1d34";
const bossElevation = 116;
type Paint = string | CanvasGradient;

function gradient(ctx: CanvasRenderingContext2D, top: number, bottom: number, colors: string[]) {
  const fill = ctx.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
  return fill;
}


function createArtwork(ctx: CanvasRenderingContext2D, width: number, floor: number, reduced: boolean) {

  function fill(path: Path2D, paint: Paint, outline?: string, weight = 1) {
    ctx.fillStyle = paint;
    ctx.fill(path);
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = weight;
      ctx.stroke(path);
    }
  }
  function oval(x: number, y: number, rx: number, ry: number, paint: Paint, outline?: string) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = paint;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  function line(x: number, y: number, endX: number, endY: number, color: string, thickness: number) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.stroke();
  }

  const shells = skins.map(skin => gradient(ctx, -26, -11, ["#ffffff", skin.shell, "#627b9a"]));
  const head = new Path2D();
  head.roundRect(-11, -26, 22, 15.5, 7);
  const face = new Path2D();
  face.roundRect(-6.5, -23.5, 17, 10.5, 5);
  const visor = gradient(ctx, -24, -13, ["#29415d", "#040e1c"]);
  const steel = gradient(ctx, -18, 19, ["#8384a1", "#41415d", "#1b162d", "#3a2a40"]);
  const brass = gradient(ctx, -30, -8, ["#ffe69c", "#f69b3c", "#a34b20"]);
  const shellPlate = new Path2D("M0 -7 L24 -9 18 10 8 18 0 28 -8 18 -18 10 -24 -9 Z");
  const helm = new Path2D("M0 -25 L16 -18 15 -4 9 2 0 6 -9 2 -15 -4 -16 -18 Z");
  const crest = new Path2D("M-18 -29 L-12 -19 -4 -16 0 -30 4 -16 12 -19 18 -29 16 -16 0 -8 -16 -16 Z");
  const eye = new Path2D("M2 -7 L12 -12 10 -6 3 -3 Z");
  const shoulder = new Path2D("M16 -7 L28 -14 36 -10 41 -3 34 2 22 3 Z");
  const fist = new Path2D("M-9 -5 L-3 -10 6 -8 10 -2 8 5 3 10 -5 8 -10 2 Z");
  const heart = new Path2D("M0 7 C-15 -3 -5 -11 0 -5 C5 -11 15 -3 0 7Z");
  const rose = gradient(ctx, -7, 7, ["#ff96bc", "#ec2864"]);
  const aqua = gradient(ctx, -7, 7, ["#98fffb", "#13d4dd", "#007796"]);
  const spark = new Path2D("M1 -4.6 L-3 .6 H-.6 L-1.4 4.6 L3 -.7 H.6 Z");
  const shield = new Path2D("M0 -7 L6 -4 V0 Q6 5 0 8 Q-6 5 -6 0 V-4 Z");
  const magnet = new Path2D("M-6 -5 H-2 V1 A2 2 0 0 0 2 1 V-5 H6 V1 A6 6 0 0 1 -6 1 Z");
  const shard = new Path2D("M-8 0 L-7 -48 L1 -74 L7 -45 L8 0 Z");
  const icicle = new Path2D("M-7 -31 H7 L5 -14 L0 0 L-5 -14 Z");
  const discharge = new Path2D("M2 -24 L-7 -10 H-1 L-4 0 L8 -15 H2 L6 -24 Z");
  const frost = gradient(ctx, -74, 0, ["#fff", "#74defb", "#1c5982"]);
  const facet = new Path2D("M1 -74 L0 -42 L-5 -3 L-7 -48 Z");
  const drone = gradient(ctx, -7, 6, ["#a7c0df", "#393459", ink]);
  const flame = new Path2D("M0 -7 Q12 -5 25 0 Q10 5 0 7 Z");
  const bug = gradient(ctx, -15, -1, ["#ff905a", "#fa3149", "#990c3a"]);

  function drawPing(frame: Pick<Frame, "playerX" | "elevation" | "shielded" | "magnetTime" | "hurt" | "skin" | "velocity" | "dashing">, stride: number) {
    const skin = skins[frame.skin];
    const y = floor - frame.elevation;
    ctx.save();
    ctx.translate(frame.playerX + 12, y);
    if (frame.dashing) {
      if (!reduced) {
        line(-54, -18, -6, -18, "#95fffaaa", 3);
        line(-39, -12, -6, -12, "#fff", 2);
        line(-29, -6, -6, -6, "#95fffaaa", 2);
      }
      oval(0, -14, 20, 17, "#82fffc42", "#82fffc");
    }
    if (!reduced && frame.elevation > 0) {
      for (let i = 1; i <= 6; i++) {
        const age = i * .023;
        const trailY = Math.min(frame.elevation - 2, frame.velocity * age + 360 * age ** 2);
        oval(-i * 4, trailY - 3, 2 - i * .23, 2 - i * .23, skin.eyes);
      }
    }
    if (frame.shielded) oval(0, -14, 19, 19, "#ffe68835", "#ffe688");
    if (frame.magnetTime) oval(0, -14, 23, 23, "#bf73ff22", "#e8baff");
    if (frame.hurt) ctx.globalAlpha = .62;
    const scarf = new Path2D();
    scarf.moveTo(0, -12);
    scarf.bezierCurveTo(-11, -16, -13, -8 + stride, -23, -13 + stride);
    scarf.quadraticCurveTo(-19, -5, -8, -9);
    scarf.lineTo(0, -8);
    fill(scarf, skin.scarf, ink, .6);
    for (const side of [-1, 1]) {
      const foot = side * (2.8 + stride * 2);
      if (y < floor) oval(foot, -1, 1.5, 3 + stride, "#ffbf54");
      oval(foot, -2 - side * stride, 3.3, 2, "#cfe0ea", ink);
    }
    oval(0, -8, 6.4, 5.7, skin.shell, ink);
    oval(1, -7, 2.3, 2.3, skin.eyes, ink);
    oval(-7, -8, 2.2, 3.3, skin.shell, ink);
    line(-4, -23, -6, -29, ink, 1.25);
    oval(-6, -29, 1.65, 1.65, "#ffa041", ink);
    fill(head, shells[frame.skin], ink, 1.1);
    fill(face, visor);
    oval(-9.5, -18, 1.9, 3, "#ffa442", ink);
    for (const x of [-1.1, 5.7]) oval(x, -18.4, 1.25, 2.5, skin.eyes);
    if (skin.name === "Overlord") {
      for (const side of [-1, 1]) line(side * 5, -24, side * 9, -29, "#ffbf50", 2);
    }
    ctx.restore();
  }

  function drawBoss(frame: Pick<Frame, "hp" | "flash" | "nextShot" | "elapsed" | "shots" | "barrier" | "reboot">, scroll: number) {
    const { hp, flash, nextShot, elapsed, shots } = frame;
    const bx = bossX(width), by = floor - bossElevation + Math.sin(scroll / 42) * 6;
    const phase = bossPhase(hp);
    const ruby = frame.reboot ? "#ef62ff" : phase === 3 ? "#ff283f" : "#ff5932";
    const charge = Math.max(0, 1 - (nextShot - elapsed) / .52);
    ctx.save();
    ctx.translate(bx, by);
    if (frame.barrier) {
      oval(0, 0, 44, 35, "#598cfe42", "#bceaff");
      oval(0, 0, 42, 33, "#719fff22", "#729fff");
    }
    fill(shellPlate, steel, ink, 1.5);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      fill(shoulder, steel, ink, 1.5);
      line(20, -8, 28, -13, "#dbc7bd", 1);
      line(25, 1, 34, 0, ruby, 1.2);
      line(10, 12, 18, 6, "#ff943a", 1.4);
      ctx.translate(30 - charge * 5, 16 + Math.sin(scroll / 34 + side) * 2 - charge * 4);
      ctx.rotate(-.38 - charge * .35);
      fill(fist, steel, ink, 1.6);
      line(-6, -4, 5, -4, "#aba2ba", 1);
      line(-7, 0, 6, 0, ruby, 1.6);
      for (const x of [-5, 0, 5]) line(x, 1, x - 1, 5, ink, 1.8);
      ctx.restore();
    }
    fill(helm, steel, ink, 1.5);
    fill(crest, brass, ink);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      fill(eye, "#ff263c", "#330d26", 1.3);
      line(4, -5.5, 9, -8, "#ffd37b", 1.5);
      line(0, -9, 15, -16, "#ffde8e", .8);
      ctx.restore();
    }
    line(0, -22, 0, -16, "#9f2f1e", 3);
    line(0, -21, 0, -17, ruby, 1.5);
    oval(0, 12, 9, 9, ink, "#b36b40");
    oval(0, 12, 5 + charge * 3, 5 + charge * 3, flash ? "#fffddd" : ruby, "#ffdb96");
    oval(0, 12, 2 + charge * 2, 2 + charge * 2, "#fff8bf");
    if (phase === 3) {
      for (let i = 0; i < 10; i++) {
        const a = scroll / 85 + i * Math.PI / 5;
        oval(Math.sin(a) * 41, Math.cos(a) * 28, 1.6, 1.6, i % 2 ? ruby : "#ffca57");
      }
    }
    if (frame.reboot) {
      for (let i = 0; i < 5; i++) {
        const y = (scroll / 5 + i * 13) % 60 - 30;
        line(-29 + i, y, 29 - i, y, "#f980ffab", 1);
      }
    }
    ctx.restore();
    for (const shot of shots) {
      const t = shot.age / .34, start = floor - shot.y;
      const x = shot.x + t * (bx - shot.x), y = start + t * (by - start);
      const blast = shot.damage === 2;
      if (blast) {
        line(shot.x, start, x, y, "#10d9ff99", 8);
        line(shot.x, start, x, y, "#ffffca", 2.5);
      }
      oval(x, y, blast ? 6 : 4, blast ? 6 : 3, "#81ffff", "#1688b4");
      oval(x, y, 2, 2, "#ffffff");
    }
  }

  function drawItem(item: Item, scroll: number) {
    if (item.hidden || item.x < -32 || item.x > width + 12 || (item.eta ?? 0) > 1) return;
    const x = item.x + 8, y = floor - item.altitude;
    if (item.kind === "laser") {
      const end = bossX(width);
      if (item.eta! > .075) {
        ctx.setLineDash([5, 4]);
        line(0, y, end, y, "#7e202a", 2.4);
        line(0, y, end, y, "#ffce68", 1.1);
        ctx.setLineDash([]);
        oval(x, y, 2.3, 4, "#fffacd");
      } else {
        line(0, y, end, y, "#a41143", 13);
        line(0, y, end, y, "#ff3b54", 9);
        line(0, y, end, y, "#fff4af", 3);
      }
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    if (item.kind === "gust") {
      for (let i = -1; i <= 1; i++) {
        const Y = -23 + i * 9;
        line(17, Y, -10, Y, "#e7ffff", 1.8);
        line(-10, Y, -5, Y - 3, "#e7ffff", 1.8);
        line(-10, Y, -5, Y + 3, "#e7ffff", 1.8);
      }
    } else if (item.kind === "slick") {
      line(-12, -1, 32, -1, "#55c7fa", 5);
      for (let i = 0; i < 4; i++) line(i * 10 - 8, 0, i * 10 - 3, -4, "#eeffff", 1.6);
    } else if (item.kind === "icicle") {
      if (item.altitude > 0) {
        line(0, 0, 0, item.altitude, "#ffbfbf99", 1);
        line(-8, item.altitude, 8, item.altitude, "#ff485b", 3);
      }
      fill(icicle, "#65d7ff", ink);
      line(-3, -26, 0, -8, "#efffff", 2);
      line(-6, -30, 6, -30, "#ff5574", 2);
    } else if (item.kind === "lightning") {
      const live = item.x < runnerX + 74;
      if (live && item.x > runnerX + 44 && !reduced) {
        for (let j = 0; j < 9; j++) {
          const start = j ? 6 * Math.sin(j * 7) : 0;
          line(start, -21 - j * 12, 6 * Math.sin((j + 1) * 7), -33 - j * 12, "#ffe8ac", 2);
        }
      }
      line(-9, -1, 9, -1, "#fc4a6a", 4);
      fill(discharge, live ? "#fff" : "#ffe678", "#9d244d", 1.6);
      if (!live) {
        line(0, -36, 0, -30, "#ffce64", 2.5);
        oval(0, -27, 1, 1, "#ffce64");
      }
    } else if (item.kind === "log" || item.kind === "avalanche") {
      const log = item.kind === "log", radius = log ? 10 : 16;
      ctx.translate(0, -radius);
      ctx.rotate(-scroll / radius);
      oval(0, 0, radius, radius, log ? "#ad5630" : "#b7e6ff", ink);
      oval(0, 0, radius - 3, radius - 3, log ? "#ffd085" : "#f7ffff", log ? "#61351f" : "#7daadc");
      if (log) oval(0, 0, 4, 4, "#c97343", "#61351f");
      line(1, 1, radius - 1, 1, log ? "#713025" : "#6c9dcf", 2);
      line(-3, -4, 0, -radius + 3, log ? "#713025" : "#6c9dcf", 1.4);
    } else if (item.kind === "wall") {
      ctx.lineCap = "butt";
      line(0, -68, 0, 0, "#6e1039", 14);
      line(0, -68, 0, 0, "#ff497d", 10);
      for (let j = 0; j <= 60; j += 10) line(-4, -j, 4, -j - 6, "#ffe0b2", 2);
    } else if (item.kind === "missile") {
      const tracking = item.eta! > .64;
      if (tracking) line(0, 0, runnerX - x, 0, "#ffe39399", .8);
      oval(0, 0, 10, 6, tracking ? "#ffa348" : "#ff2b62", ink);
      oval(-4, 0, 3, 3, "#fffbd2");
      line(7, 0, 18, 0, "#ffb354", 4);
    } else if (item.kind === "shield") {
      oval(0, 0, 10, 10, "#653818", "#ffe688");
      fill(shield, "#ffbf38", "#fff");
      line(0, -4, 0, 4, "#fff6c8", 1.5);
    } else if (item.kind === "magnet") {
      oval(0, 0, 10, 10, "#481f79", "#edceff");
      fill(magnet, "#db93ff", "#fff", .7);
      for (const side of [-1, 1]) line(side * 4, -5, side * 4, -3, "#fff", 3);
    } else if (item.kind === "heart") {
      oval(0, 0, 10, 10, "#ffb8da55");
      fill(heart, rose, "#fff", 1.25);
      line(-2.5, -.8, 2.5, -.8, "#fff", 1.5);
      line(0, -3.3, 0, 1.7, "#fff", 1.5);
    } else if (item.kind === "packet") {
      oval(0, 0, 9, 9, "#3fffff38");
      oval(0, 0, 6.9, 6.9, aqua, ink);
      oval(0, 0, 5.4, 5.4, "#007c98", "#bbffff");
      fill(spark, "#edffff");
    } else if (item.kind === "ice") {
      for (const side of [-1, 1, 0]) {
        ctx.save();
        ctx.translate(side * 6, 0);
        ctx.rotate(side * .16);
        ctx.scale(side ? .65 : 1, side ? .52 : 1);
        fill(shard, frost, "#163850");
        fill(facet, "#f2ffffb5");
        ctx.restore();
      }
      oval(0, -15, 5, 5, "#d92249", "#fff");
      line(0, -18, 0, -15, "#fff", 1.5);
      oval(0, -12.5, .8, .8, "#fff");
    } else if (item.kind === "drone") {
      for (const side of [-1, 1]) {
        line(side * 5, 0, side * 10, -5, ink, 2);
        oval(side * 10, -6, 5 + Math.sin(scroll / 3), 1.2, "#ffce87", ink);
      }
      oval(0, 0, 10, 6.4, drone, ink);
      line(-4, 1, 4, 1, "#ff3858", 3);
      oval(0, 1, 1.2, 1.2, "#ffebb6");
    } else if (item.kind === "bolt") {
      fill(flame, "#ff7046");
      oval(0, 0, 7.6, 7.6, "#ff3350", "#7c1235");
      oval(-1, 0, 4.4, 4.4, "#ffb056");
      oval(-2, 0, 2.2, 2.2, "#fffddd");
    } else {
      if (item.kind === "hopper") {
        oval(0, item.altitude, 8, 1.5, "#06162e72");
        line(-6, -1, 6, -1, "#ffdb68", 2);
      }
      for (const side of [-1, 1]) {
        line(side * 3, -11, side * 7, -17, ink, 1.2);
        oval(side * 7, -17, 1.2, 1.2, "#ff675c");
        line(side * 3, -6, side * 8, -1.5 + side * Math.sin(scroll / 4), ink, 2.3);
      }
      oval(0, -8, 8.6, 7.2, bug, ink);
      oval(0, -7, 6.9, 4.2, "#30162b");
      line(-4, -8, -2, -6.7, "#ffeebe", 1.6);
      line(4, -8, 2, -6.7, "#ffeebe", 1.6);
    }
    ctx.restore();
  }

  return { oval, drawPing, drawBoss, drawItem };
}

export function drawPortrait(canvas: HTMLCanvasElement, isBoss: boolean, skin: number) {
  const ctx = canvas.getContext("2d")!;
  const { width, height } = canvas;
  const art = createArtwork(ctx, width, height, true);
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.lineJoin = ctx.lineCap = "round";
  // Frame the same characters as the playfield, without their movement or effects.
  if (isBoss) {
    ctx.scale(width / 86, height / 76);
    ctx.translate(43 - bossX(width), 37 - (height - bossElevation));
    art.drawBoss({ hp: bossHealth, flash: 0, nextShot: 1, elapsed: 0, shots: [], barrier: 0, reboot: false }, 0);
  } else {
    ctx.scale(width / 43, height / 38);
    ctx.translate(12 - runnerX, 33 - height);
    art.drawPing({ playerX: runnerX, elevation: 0, shielded: false, magnetTime: 0, hurt: 0, skin, velocity: 0, dashing: false }, 0);
  }
  ctx.restore();
}

export function createScene(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const cssWidth = Math.max(1, canvas.clientWidth), cssHeight = Math.max(1, canvas.clientHeight);
  const aspect = cssWidth / cssHeight;
  // Game units stay independent of screen density and the backing buffer.
  const width = Math.max(264, Math.round(270 * aspect));
  const height = Math.round(width / aspect);
  const area = cssWidth * cssHeight;
  let ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4_000_000 / area));
  function setResolution() {
    canvas.width = Math.round(cssWidth * ratio);
    canvas.height = Math.round(cssHeight * ratio);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.imageSmoothingEnabled = false;
  }
  function reduceResolution() {
    const lower = Math.max(.75, Math.sqrt(1_000_000 / area), ratio * .8);
    if (lower >= ratio) return;
    ratio = lower;
    setResolution();
  }
  setResolution();
  const floor = height * .82;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const landscape = createLandscape(ctx, width, floor);
  const { oval, drawPing, drawBoss, drawItem } = createArtwork(ctx, width, floor, reduced);

  function draw(frame: Frame) {
    const { index, elapsed, distance, items, bursts } = frame;
    const scroll = reduced ? 0 : distance;
    ctx.fillStyle = "#10132c";
    ctx.fillRect(0, floor - 1, width, height - floor + 1);
    if (frame.previous !== index && elapsed < 1 && !reduced) {
      landscape(frame.previous, scroll);
      ctx.globalAlpha = elapsed;
    }
    landscape(index, scroll);
    if (!reduced) {
      ctx.globalAlpha = .65;
      const rain = index === 1, snow = index === 2, ember = index === bossLevel;
      const count = width / (rain ? 2.4 : snow ? 3 : ember ? 7 : 18);
      if (rain) {
        const pulse = Math.max(0, 1 - Math.abs(elapsed % 5.8 - 2.6) * 3);
        ctx.fillStyle = `rgba(183, 188, 255, ${pulse * .15})`;
        ctx.fillRect(0, 0, width, floor);
      }
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const speed = .7 + (i * 37 % 11) / 16;
        const t = elapsed * speed;
        const drift = rain ? t * 78 : t * 14 + 5 * Math.sin(t * 1.6 + i);
        const x = (i * 179 - drift % width + width) % width;
        const fall = t * (rain ? 240 : snow ? 24 : ember ? -45 : 11);
        const y = (i * 73 + fall % floor + floor) % floor;
        ctx.moveTo(x, y);
        if (rain) ctx.lineTo(x - 2, y + 6);
        else if (!index) ctx.ellipse(x, y, 1.7, .65, t + i, 0, Math.PI * 2);
        else ctx.arc(x, y, speed * .72, 0, Math.PI * 2);
      }
      if (rain) {
        ctx.strokeStyle = "#d2eaff62";
        ctx.lineWidth = .55;
        ctx.stroke();
      } else {
        ctx.fillStyle = snow ? "#edffffbd" : ember ? "#ffad69" : "#d9ff7ebd";
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    oval(frame.playerX + 12, floor + .4, 11, 1.7, "#041122aa");
    if (index === bossLevel && frame.hp) drawBoss(frame, scroll);
    for (const item of items) drawItem(item, scroll);
    drawPing(frame, Math.sin(scroll / 6));
    if (frame.shock) {
      const radius = (1 - frame.shock / .42) * width;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, floor);
      ctx.clip();
      ctx.globalAlpha = frame.shock / .42;
      oval(frame.playerX + 12, floor - frame.elevation - 14, radius, radius * .6, "#70fff614", "#a8ffff");
      ctx.restore();
    }
    for (const burst of bursts) {
      const r = burst.age * 78;
      ctx.globalAlpha = 1 - burst.age / .32;
      for (let i = 0; i < 10; i++) {
        const dy = burst.landing ? -Math.abs(Math.sin(i * .63)) * r * .54 : r * Math.sin(i * .63) + r * burst.age;
        oval(burst.x + r * Math.cos(i * .63), floor - burst.y + dy, 1.45, 1.45, burst.color);
      }
    }
    ctx.globalAlpha = 1;
    // Uncover the hero from the left as the same sweep runs backwards on exit.
    if (frame.reveal < 1) {
      ctx.save();
      ctx.resetTransform();
      for (let y = 0; y < height; y += 6) {
        const edge = (1.12 - frame.reveal * 1.28 + .05 * Math.sin(y * 12) + .06 * Math.sin(y / 31)) * width;
        const top = Math.round(y * canvas.height / height);
        const bottom = Math.round((y + 6) * canvas.height / height);
        const right = Math.max(0, Math.round(edge / 6) * 6);
        ctx.clearRect(0, top, Math.round(right * canvas.width / width), bottom - top);
      }
      ctx.restore();
    }
  }

  return { width, cssWidth, cssHeight, draw, reduceResolution };
}
