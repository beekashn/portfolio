"use client";

import { useEffect, useRef } from "react";
import { noise, pixelBrush } from "./pixel-landscape";

const height = 96;
const bank = 64;

// Each pair of recovered memories brings daylight a little closer.
const phases = [
  { sky: ["#050b23", "#192053", "#5c467e"], snow: "#839fe2", sun: "#839dda", water: "#20325e", y: 0 },
  { sky: ["#0a1441", "#344887", "#8386c7"], snow: "#d1ecff", sun: "#d6f7ff", water: "#48539a", y: 18 },
  { sky: ["#171849", "#634998", "#e488a8"], snow: "#ffe0ec", sun: "#ffefce", water: "#755496", y: 23 },
  { sky: ["#44439c", "#c066aa", "#ff986c"], snow: "#ffdec0", sun: "#ffbf73", water: "#a6639e", y: 35 },
  { sky: ["#745ac5", "#ff907c", "#ffd677"], snow: "#ffe6b7", sun: "#ffdf86", water: "#ea8677", y: 29 },
  { sky: ["#536bd1", "#f088a4", "#ffc478"], snow: "#fff1c5", sun: "#ffeb99", water: "#ba76ac", y: 21 },
];

// Drawn at the lake's native pixel size. Leave the visor clear for the eyes.
const pingArt = [
  ".....................###",
  "....................#yyo#",
  "....................#wor#",
  ".....................###",
  ".....................#s#",
  "....................#s#",
  "................#########",
  ".............###wwwwwwwww###",
  "...........##swwwwwwwwwwwww+##",
  ".........##swwwwwwwwwwwwwwwww+#",
  "........#bswwwwwsssssssssswwww+#",
  ".......#bswwwsssbbbbbbbbbbsswww+#",
  "......#bswwssbb############bbwww+#",
  ".....#bswwsb##gggggggggggggg##sww+#",
  ".....#bswsb#gggg::::::::::::gg#sw+#",
  "....#bsssb#g::gg::::::::::::::g#sw+##",
  "...#bb###b#::::::::::::::::::::#sw+#o#",
  "..####oyo##:::::::::::::::::::::#sw#or#",
  ".#ryyyyoor#:::::::::::::::::::::#sw#or#",
  "#royyooorr#:::::::::::::::::::::#sw#or#",
  "#oyoorrrro#:::::::::::::::::::::#s+#or#",
  "#oyoorrbro#::::::::::::::::::::#bs+#r#",
  "#oyoorrrro#::::::::::::::::::::#sw+##",
  "#rooooooro##::::::::::::::::::#sww+#",
  ".#roooorr#ss##::::::::::::::##sww+#",
  "..#rrrrr#bssss##############swww+#",
  "...#####bvvsssssssssssssssswww++#",
  ".......#bbvvsssssssssssssswww++#",
  "........##bvvvssssssssssssww+##",
  "..........###bvvvvvvvvvvvb###",
  "..........#sw#############sw#",
  "........##sww#sswwwwwwwws#wws##",
  "........#swws#swwwwowowwws#sww+#",
  "........#sssb#swwwwooowwws#bss+#",
  "........#roor#vswwwwowwwsb#roor#",
  ".........#ssb##vssssssssb##bss#",
  "..........###ss##########ss###",
  "...........#swwws##..##swwws#",
  "..........#bsssssb#..#bsssssb#",
  "..........#########..#########",
];

function createScene(ctx: CanvasRenderingContext2D, completed: number) {
  const w = ctx.canvas.width;
  const phase = phases[completed >= 8 ? 5 : Math.ceil(completed / 2)];
  const night = completed < 5;
  const sunX = Math.round(w * .82);
  const pingX = Math.round(w * .2);
  const ink = "#080f2b";

  function layer() {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = height;
    const brush = canvas.getContext("2d")!;
    return { canvas, brush, ...pixelBrush(brush) };
  }

  const sky = layer();
  sky.gradient(0, 39, phase.sky);
  if (completed > 0) {
    const r = night ? 6 : 8;
    const glow = sky.brush.createRadialGradient(sunX, phase.y, r, sunX, phase.y, r * 4);
    glow.addColorStop(0, phase.sun + "a0");
    glow.addColorStop(1, phase.sun + "00");
    sky.brush.fillStyle = glow;
    sky.brush.fillRect(0, 0, w, bank);
    for (let y = -r; y <= r; y++) {
      const dx = Math.round(Math.sqrt(r * r - y * y));
      sky.rect(sunX - dx, phase.y + y, 2 * dx + 1, 1, phase.sun);
    }
  }

  const shore = layer();
  const { rect } = shore;
  // Light the east faces and break the snow line into short, stepped ridges.
  function ridge(profile: number[], shade: string, light: string, snowy = false) {
    for (let x = 0; x < w; x++) {
      const u = x / w * (profile.length - 1);
      const i = Math.floor(u);
      const slope = profile[i + 1] - profile[i];
      const y = Math.round(profile[i] + slope * (u - i) + noise(x) * 1.8 + Math.sin(x * .38));
      const lit = slope + 4 * Math.sin(x * .57) > 0;
      rect(x, y, 1, bank - y, lit ? light : shade);
      if (snowy) {
        const cap = (35 - y) * (lit ? .68 : .36) + noise(x + 17) * 3;
        if (cap > 0) {
          rect(x, y, 1, cap + 2, lit ? light : "#6572b6");
          rect(x, y, 1, cap, lit ? phase.snow : "#a6b7ec");
          rect(x, y + cap, 1, noise(x + 34) * 4, lit ? phase.sky[2] : "#7c84ce");
        }
      }
    }
  }
  ridge([34, 27, 31, 21, 29, 22, 16, 23, 19, 30, 20, 10, 17, 24, 21, 29, 24, 32, 29, 35, 38, 33, 30, 35, 29],
    "#414692", "#9784d1", true);
  ridge([40, 31, 38, 28, 36, 40, 31, 36, 30, 43, 39, 34, 39, 35, 40], "#363980", "#5855a0");
  ridge([39, 34, 42, 40, 46, 51, 44, 46, 38, 42, 47, 38, 45], "#242a64", "#383c83");

  // Forest, Peace Pagoda and the houses along Phewa Lake.
  const pagoda = Math.round(w * .74);
  for (let x = 0; x < w; x++) {
    const distance = (x - pagoda) / (w * .12);
    const top = 54 - 10 * Math.exp(-distance * distance) + 2 * Math.sin(12 * x / w);
    rect(x, top - noise(x) * 3, 1, 16, "#142653");
    rect(x, top + noise(x + 8) * 4, 1, 18, noise(x) > .6 ? "#203966" : "#17305a");
  }
  rect(pagoda - 7, 43, 15, 2, "#ac647d");
  rect(pagoda - 5, 42, 11, 1, "#fbbe97");
  for (let j = 0; j < 4; j++) {
    rect(pagoda - j - 1, 38 + j, j * 2 + 3, 1, "#aca7e1");
    rect(pagoda, 38 + j, j + 2, 1, phase.snow);
  }
  rect(pagoda, 34, 1, 5, "#ffc052");
  rect(pagoda - 1, 36, 3, 1, "#ffe790");

  const lights: { x: number; y: number }[] = [];
  for (let x = 0; x < w; x += 8) {
    if (noise(x + 41) < .22) continue;
    const y = 54 + Math.round(noise(x) * 6);
    const size = 5 + Math.round(noise(x + 1) * 5);
    rect(x, y, size, 63 - y, "#68609c");
    rect(x + 3, y, size - 3, 63 - y, "#aa86b4");
    rect(x - 1, y, size + 2, 2, "#563563");
    rect(x + 2, y, size, 1, "#f88288");
    for (let dx = 1; dx < size - 1; dx += 3) {
      rect(x + dx, y + 3, 2, 2, "#282552");
      if (completed >= 3 && noise(x + dx) < completed / 9) lights.push({ x: x + dx, y: y + 3 });
    }
  }
  for (let x = 0; x < w; x++) rect(x, 61 + noise(x * 3) * 2, 1, 3, "#0f2149");

  shore.gradient(bank, height, ["#172960", "#434e96", phase.water]);
  // Mirror the shore once, with a little horizontal displacement on each row.
  shore.brush.globalAlpha = .48;
  for (let y = 0; y < height - bank; y++) {
    const offset = Math.round((noise(y) - .5) * (2 + y * .3));
    shore.brush.drawImage(shore.canvas, 0, bank - y - 1, w, 1, offset, bank + y, w, 1);
  }
  shore.brush.globalAlpha = 1;
  rect(0, bank, w, 1, phase.snow + "99");
  if (night) {
    shore.brush.globalCompositeOperation = "source-atop";
    rect(0, 0, w, height, completed === 0 ? "#080f30a8" : "#11144255");
  }

  const front = layer();
  const dot = front.rect;
  const rim = night ? "#777eb3" : "#ffa878";
  // The flowering branch frames the view without covering the peaks.
  for (let y = 0; y < 86; y++) {
    const x = Math.max(-4, .14 * w * (1 - Math.sqrt(y / 48)));
    dot(x - 5, y, 8, 1, ink);
    dot(x + 1, y, 2, 1, "#373064");
  }
  for (let i = 0; i < w * .62; i++) {
    const x = noise(i) * w * .32;
    const y = noise(i + 1) * 14 - 4 + Math.sin(x * .24) * 3;
    dot(x, y, 5, 4, noise(i + 2) > .42 ? ink : "#1b2251");
    if (i % 5 === 0) dot(x + 2, y + 3, 3, 2, night ? "#615189" : "#ed6892");
  }
  for (let x = 0; x < w * .36; x++) {
    const y = 77 + Math.round(Math.max(0, x - .29 * w) ** 2 * 12 / (.07 * w) ** 2 + noise(x) * 2);
    dot(x, y, 1, 20, ink);
    dot(x, y, 1, 4 + noise(x + 10) * 9, "#373664");
    dot(x, y, 1, 2 + noise(x + 2) * 2, "#826197");
    dot(x, y, 1, 1, rim);
  }
  for (let i = 0; i < 34; i++) {
    const x = Math.round(w * noise(i + 32));
    if (x > w * .11 && x < w * .32) continue;
    const h = 4 + Math.round(noise(x) * (x < w * .1 ? 32 : 10));
    for (let j = 0; j < h; j++) {
      const r = Math.floor(j * .22 * (.5 + noise(j)));
      dot(x - r, height - h + j, 2 * r + 1, 1, ink);
    }
  }

  const shell: Record<string, string> = {
    "#": "#171939", ":": "#081523", g: "#263951", b: "#545783",
    v: "#8689b0", s: night ? "#b9c9ec" : "#d1cde8", w: night ? "#e1ecff" : "#fff9f1",
    "+": phase.snow, r: "#c64b32", o: "#ff873e", y: "#ffcf76",
  };
  const left = pingX - 19;
  const top = 79 - pingArt.length;
  dot(pingX - 15, 78, 29, 2, "#100c32a6");
  dot(pingX - 11, 79, 21, 1, ink);
  pingArt.forEach((line, y) => {
    for (let x = 0; x < line.length; x++) {
      if (line[x] !== ".") dot(left + x, top + y, 1, 1, shell[line[x]]);
    }
  });

  const { rect: pixel } = pixelBrush(ctx);
  return (t: number) => {
    ctx.drawImage(sky.canvas, 0, night ? 0 : -Math.round(2 - 2 * Math.cos(t / 18)));
    if (night) {
      for (let i = 1; i < w / 4; i++) {
        const x = noise(i) * w, y = noise(i + 89) * 32;
        if (Math.abs(x - sunX) < 10) continue;
        const bright = Math.sin(t * 1.8 + i * 17) > .75;
        pixel(x, y, 1, 1, bright ? "#fffbe0" : "#bcd4ff88");
        if (bright && i % 9 === 0) {
          pixel(x - 1, y, 3, 1, "#fffeea");
          pixel(x, y - 1, 1, 3, "#fffeea");
        }
      }
    }
    for (let i = 0; i < w / 22; i++) {
      const x = (noise(i + 32) * (w + 56) + t * (1 + i % 3)) % (w + 56) - 44;
      const y = 5 + noise(i) * 26;
      const tint = night ? "#7977b34d" : "#ffb398ad";
      pixel(x, y, 20 + noise(i) * 22, 1, tint);
      pixel(x + 8, y - 2, 17, 2, tint);
      pixel(x + 15, y - 3, 6, 1, tint);
    }
    ctx.drawImage(shore.canvas, 0, 0);
    for (const { x, y } of lights) {
      const lit = Math.sin(t + x) > -.72;
      pixel(x, y, 2, 2, lit ? "#ffdc8a" : "#e29772");
      if (lit) pixel(x, bank + 2 + Math.sin(x + t), 1, 2 + noise(x) * 4, "#ffba747a");
    }
    for (let i = 0; i < w / 2; i++) {
      const x = noise(i) * w + Math.sin(t + i) * 2;
      pixel(x, bank + 1 + noise(i + 2) * 30, 2 + noise(i + 5) * 9, 1, "#b0beff33");
    }
    if (completed > 0) {
      for (let y = 0; y < 32; y++) {
        const shift = Math.sin(y * 7 + t * 1.7);
        const r = Math.round(2 + noise(y) * 7 + shift * 2);
        pixel(sunX - r + shift * 3, bank + y, 2 * r, 1, phase.sun + (y % 3 ? "96" : "40"));
        if (shift > .1) pixel(sunX - r * 2, bank + y, r * 4, 1, phase.sun + "88");
      }
    }
    ctx.drawImage(front.canvas, 0, 0);

    const mint = "#42ffdf";
    const face = left + 21;
    for (const side of [-1, 1]) {
      const x = face + side * 5;
      const y = top + 18;
      if (t % 4.7 > 4.52) {
        pixel(x - 1, y + 1, 3, 1, mint);
      } else {
        pixel(x - 1, y - 2, 3, 5, "#42ffdf22");
        pixel(x - 1, y - 1, 3, 3, "#42ffdf88");
        pixel(x, y - 2, 1, 5, mint);
      }
      pixel(face + side * 2, y + 1, 1, 1, mint);
    }
    pixel(face - 1, top + 20, 3, 1, mint);
  };
}

export function drawHomecoming(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, scale: number) {
  const scene = document.createElement("canvas");
  scene.width = width / scale;
  scene.height = height;
  const brush = scene.getContext("2d");
  if (!brush) throw new Error("Canvas unavailable");
  createScene(brush, 8)(0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(scene, x, y, width, height * scale);
}

export default function MissionScene({ completed }: { completed: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer: number | undefined;
    let draw: ((time: number) => void) | undefined;
    let time = 0;

    const update = () => {
      window.clearInterval(timer);
      if (!visible || document.hidden || !canvas.clientHeight || !canvas.clientWidth) return;
      const width = Math.round(height * canvas.clientWidth / canvas.clientHeight);
      if (!draw || width !== canvas.width) {
        canvas.width = width;
        canvas.height = height;
        draw = createScene(ctx, completed);
      }
      const render = draw;
      render(reduced.matches ? 0 : time);
      if (!reduced.matches) {
        timer = window.setInterval(() => {
          time += .08;
          render(time);
        }, 80);
      }
    };

    const resize = new ResizeObserver(update);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    resize.observe(canvas);
    visibility.observe(canvas);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    return () => {
      window.clearInterval(timer);
      resize.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
    };
  }, [completed]);

  return <canvas ref={ref} aria-hidden="true" />;
}
