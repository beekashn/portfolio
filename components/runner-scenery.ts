import { bossLevel, levels } from "./runner-levels";

const worlds = [
  { sky: ["#10488a", "#55c7f2", "#fff5bb"], rim: "#d5ff76", face: "#679322", rock: "#234332" },
  { sky: ["#0b1031", "#504888", "#b797d9"], rim: "#b5cdff", face: "#485984", rock: "#202842" },
  { sky: ["#081630", "#265084", "#ffbbbf"], rim: "#f4ffff", face: "#8ee2ff", rock: "#34649c" },
  { sky: ["#150e29", "#912647", "#ff8048"], rim: "#ff9460", face: "#693044", rock: "#2b1f32" },
];

if (process.env.NODE_ENV === "development") {
  console.assert(worlds.length === levels.length, "Each level needs a landscape.");
}

// Keep the same rock faces and silhouettes on retries and resize.
function noise(i: number) {
  const value = Math.sin(i * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function panorama(index: number, w: number, h: number) {
  const layer = document.createElement("canvas");
  layer.width = w;
  layer.height = h;
  const ctx = layer.getContext("2d")!;
  const valley = index === 0, storm = index === 1, ice = index === 2, lava = index === bossLevel;
  const size = Math.min(w, h);
  function rect(x: number, y: number, width: number, height: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }
  function gradient(top: number, bottom: number, colors: string[]) {
    const paint = ctx.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    ctx.fillStyle = paint;
    ctx.fillRect(0, top, w, h - top);
  }

  gradient(0, h * .67, worlds[index].sky);
  if (ice || lava) {
    for (let i = 0; i < w * .45; i++) {
      const x = noise(i) * w, y = noise(i + 314) * h * .5;
      rect(x, y, 1, 1, "#fff3d8bf");
      if (i % 17 === 0) {
        rect(x - 1, y, 3, 1, "#fff6dc");
        rect(x, y - 1, 1, 3, "#fff6dc");
      }
    }
  }
  if (valley || lava) {
    const x = Math.round(w * (lava ? .54 : .77)), y = Math.round(h * .25);
    const r = Math.round(size * (lava ? .14 : .082));
    const glow = ctx.createRadialGradient(x, y, r, x, y, r * 2.35);
    glow.addColorStop(0, lava ? "#ff5821" : "#fff6aed9");
    glow.addColorStop(1, "#ffcf6000");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.round(Math.sqrt(r * r - dy * dy));
      rect(x - dx, y + dy, dx * 2 + 1, 1, lava ? "#ffb64a" : "#fffbd6");
      if (lava && Math.abs(dy) <= r - 2) {
        const core = Math.round(Math.sqrt((r - 2) ** 2 - dy * dy));
        rect(x - core, y + dy, core * 2 + 1, 1, "#20132c");
      }
    }
  }
  if (ice) {
    const light = ctx.createLinearGradient(0, 0, 0, h * .42);
    light.addColorStop(0, "#49ead800");
    light.addColorStop(1, "#69ffdd");
    ctx.fillStyle = light;
    for (let x = 0; x < w; x++) {
      const bottom = h * (.24 + .075 * Math.sin(x / w * 6) + .02 * Math.sin(x / 14));
      ctx.globalAlpha = .3 + noise(x) * .5;
      ctx.fillRect(x, 0, 1, Math.round(bottom));
      ctx.fillRect(x, bottom - 4, 1, 4);
    }
    ctx.globalAlpha = 1;
  } else {
    for (let i = 0; i < w / 12; i++) {
      const x = noise(i + 34) * w, y = (.1 + noise(i) * .34) * h;
      if ((valley || lava) && Math.abs(x - w * (lava ? .54 : .77)) < size * .18) continue;
      const span = 15 + noise(i + 50) * 47;
      const tint = valley ? "#fffce39c" : lava ? "#48193575" : "#14163573";
      rect(x - span / 2, y, span, 3, tint);
      rect(x - span / 4, y - 3, span * .55, 3, tint);
      rect(x - 4, y - 5, span * .2, 2, tint);
    }
  }
  if (storm) {
    for (const side of [0, -1, 1]) {
      for (let y = Math.floor(h * (side ? .24 : .12)); y < h * (side ? .42 : .54); y++) {
        const x = w * .64 - y * .36 + Math.sin(y / 7) * 4 + Math.sin(y / 2) * 1.6 +
          side * (y - h * .24) * .94;
        rect(x - 5, y, 12, 1, "#be98ff42");
        rect(x - 1, y, side ? 2 : 3, 1, "#efe4ff");
      }
    }
  }

  // Each profile runs across the whole viewport, including on portrait screens.
  function ridge(profile: number[], sun: string, shadow: string, snow = false) {
    for (let x = 0; x < w; x++) {
      const u = x / w * (profile.length - 1), i = Math.floor(u);
      const slope = profile[i + 1] - profile[i];
      const y = Math.round((profile[i] + slope * (u - i)) * h / 100 +
        Math.sin(x * .17) * 2 + Math.sin(x * .63) + noise(x) * 2);
      const lit = slope + Math.sin(x * .43) * 6 < 0;
      rect(x, y, 1, h - y, lit ? sun : shadow);
      if (snow) {
        const cap = (h * .62 - y) * (lit ? .58 : .32) + 3 * Math.sin(x * .47) + 3 * noise(x);
        if (cap > 0) rect(x, y, 1, cap, lit ? "#fff3ed" : "#aac9f6");
      }
    }
  }

  ridge([48, 40, 53, 33, 47, 42, 55, 36, 49, 39, 52],
    valley ? "#76bebb" : ice ? "#8eaddb" : lava ? "#923454" : "#6c6ca6",
    valley ? "#599ca7" : ice ? "#647fb9" : lava ? "#682040" : "#484e8b", ice);

  if (valley || ice) {
    if (valley) {
      ridge([47, 56, 41, 50, 57, 65, 52, 37, 49, 54, 42], "#51a678", "#287986");
      ridge([55, 62, 57, 66, 72, 63, 67, 56, 49], "#94c955", "#36865c");
    } else {
      ridge([47, 32, 56, 45, 52, 27, 43, 34, 58, 47, 40], "#5486c0", "#31538c", true);
      ridge([58, 65, 57, 66, 71, 65, 57, 59, 53], "#4d83b4", "#2d5a93");
    }
    const bank = Math.round(h * .76);
    gradient(bank, h, ice ? ["#c4eaff", "#638eca"] : ["#99f2ee", "#249fc1", "#074972"]);
    for (let y = bank; y < h; y++) {
      const t = (y - bank) / (h - bank);
      const bend = w * (.52 + Math.cos(6 * t) * .12);
      const span = w * (.19 + .17 * t + .025 * Math.sin(y / 4));
      const shore = ice ? "#96bfe4" : "#77b845";
      rect(0, y, bend - span, 1, shore);
      rect(bend + span, y, w, 1, shore);
      rect(bend - span + noise(y) * span * 1.8, y, 3 + noise(y + 3) * 13, 1, "#ffffff80");
    }
    const lip = Math.round(h * .54), edge = Math.round(w * .69);
    for (let x = edge; x < w; x++) {
      const top = lip - Math.floor((x - edge) / w * 36) * 3;
      const lit = noise(Math.floor(x / 5)) > .55;
      rect(x, top, 1, bank - top, ice ? (lit ? "#5796ca" : "#4279af") : (lit ? "#4e7368" : "#365655"));
      rect(x, top, 1, 5 + noise(x) * 8, ice ? "#b7eaff" : "#63963e");
      rect(x, top, 1, 3, ice ? "#ffffff" : "#b8da62");
      if (x > edge + 4 && x < edge + w * .095) {
        const end = ice ? bank - noise(x) * 12 : bank + noise(x) * 5;
        rect(x, top, 1, end - top, noise(x + 8) < .4 ? "#e8ffff" : "#83ddfa");
        if (valley) rect(x - 3, end - 2, 6, 3, "#c4ffffaa");
      }
    }
    for (let x = 2; x < w; x += 4) {
      if (x > w * .44 && x < w * .81) continue;
      const base = x < edge ? bank - Math.abs(Math.sin(x / 39)) * 4 : lip - Math.floor((x - edge) / w * 36) * 3;
      const height = 4 + Math.floor(noise(x) * 13);
      for (let y = 0; y < height; y++) {
        const spread = Math.floor(y / 5);
        rect(x - spread, base - height + y, spread * 2 + 1, 1, ice ? "#35659a" : "#226657");
      }
    }
  } else if (storm) {
    ridge([34, 59, 24, 52, 71, 58, 47, 67, 62, 31, 53, 25, 46], "#3a4076", "#23274f");
    ridge([49, 51, 57, 82, 91, 86, 77, 54, 48, 40], "#222849", "#131931");
    const left = Math.round(w * .21), right = Math.round(w * .8);
    for (let x = left; x <= right; x++) {
      const t = (x - left) / (right - left);
      const y = h * (.58 + .085 * Math.sin(t * Math.PI));
      rect(x, y, 1, 4, "#10162b");
      rect(x, y - 10, 1, 1, "#201e38");
      if (x % 9 === 0) rect(x, y - 10, 1, 12, "#201e38");
      if (x % 5) rect(x, y, 1, 1, "#9486a4");
    }
    for (const x of [left, right]) {
      rect(x - 2, h * .58 - 20, 5, 30, "#14182b");
      rect(x - 3, h * .58 - 18, 7, 9, "#f18b3a");
      rect(x - 1, h * .58 - 17, 3, 6, "#fff7b4");
    }
  } else {
    ridge([42, 58, 48, 64, 58, 70, 51, 63, 47, 51], "#6d2644", "#461d39");
    const base = Math.round(h * .53);
    const unit = Math.round(size / 24);
    for (let i = -3; i <= 3; i++) {
      const x = w * .27 + i * unit;
      const top = base - unit * (i === 0 ? 6 : i % 2 ? 4 : 2);
      rect(x, top, unit, h - top, "#24182e");
      rect(x, top, 2, base - top, "#64314b");
      rect(x, top - 3, 3, 4, "#24182e");
      rect(x + unit - 3, top - 3, 3, 4, "#24182e");
      rect(x + unit / 2, top + 6, 2, 5, "#ff9c49");
    }
    ridge([58, 54, 50, 52, 62, 79, 71, 75, 64, 54, 66], "#372039", "#1e162e");
    gradient(Math.round(h * .89), h, ["#ffad4e", "#c9382b", "#531d39"]);
    for (const start of [.16, .19, .31, .78]) {
      const top = Math.round(h * (start > .5 ? .67 : .56));
      for (let y = top; y < h * .91; y++) {
        const x = w * start + Math.floor((y - top) / 19) * 3;
        rect(x, y, 7, 1, "#ef4025");
        rect(x + 1, y, 2 + noise(y) * 2, 1, "#ffb43e");
      }
    }
  }
  // Bake the shade into the scenery so the track and characters stay at full contrast.
  gradient(0, h, ["#0b15312e", "#0b153143", "#0b153175"]);
  return layer;
}

// Paint a repeating strip once. It scrolls at the same speed as the hazards.
function track(index: number) {
  const strip = document.createElement("canvas");
  strip.width = 384;
  strip.height = 24;
  const ctx = strip.getContext("2d")!;
  const { rim, face, rock } = worlds[index];
  ctx.fillStyle = rock;
  ctx.fillRect(0, 6, strip.width, 14);
  ctx.fillStyle = face;
  ctx.fillRect(0, 6, strip.width, 6);
  ctx.fillStyle = rim;
  ctx.fillRect(0, 6, strip.width, 2);
  for (let i = 0; i < 96; i++) {
    const x = i * 139 % strip.width;
    const depth = 2 + (i * 31 % 9);
    ctx.fillStyle = i % 3 ? rock : "#10132c";
    ctx.fillRect(x, 15, depth, 4 + i % 6);
    if (!index) {
      ctx.fillStyle = i % 2 ? "#99cd34" : face;
      ctx.fillRect(x, 6 - depth / 2, 2, depth / 2);
      ctx.fillRect(x, 9, 4, depth);
      ctx.fillStyle = rim;
      ctx.fillRect(x, 6, depth, 2);
    } else if (index === 2) {
      ctx.fillStyle = i % 2 ? face : "#56a9e8";
      ctx.fillRect(x, 10, 3, depth);
      ctx.fillRect(x, 10, 1, depth + 3);
      ctx.fillStyle = rim;
      ctx.fillRect(x, 5, depth, 4);
    } else if (i % 4 === 0) {
      ctx.fillStyle = index === bossLevel ? "#ff572b" : "#10172c";
      ctx.fillRect(x, 6, 3, 6);
      ctx.fillRect(x + 2, 11, 3, 6);
      ctx.fillRect(x, 16, 3, 4);
    } else {
      ctx.fillStyle = index === bossLevel ? "#2c2030" : "#8bafe3";
      ctx.fillRect(x, 7 + i % 5, depth, 1);
    }
  }
  return strip;
}

// Only nearby scenery scrolls. Distant landmarks stay anchored.
function foreground(index: number) {
  const layer = document.createElement("canvas");
  layer.width = 256;
  layer.height = 50;
  const ctx = layer.getContext("2d")!;
  const forest = index === 0 || index === 2;
  const shade = ["#174e42", "#11162c", "#1f3f70", "#20152d"][index];
  for (let x = 0; x < layer.width; x++) {
    const top = Math.round(39 + Math.sin(x * Math.PI / 64) * 5 + noise(x) * 3);
    ctx.fillStyle = shade;
    ctx.fillRect(x, top, 1, 50 - top);
    if (forest && x % 16 === 8) {
      const height = 6 + Math.round(noise(x + 1) ** 3 * 26);
      for (let y = 0; y < height; y++) {
        const branch = Math.floor(y * .18 + (y % 6) * .55);
        ctx.fillStyle = index === 2 && y % 6 === 0 ? "#acccee" : shade;
        ctx.fillRect(x - branch, top - height + y, 2 * branch + 1, 1);
      }
    } else if (!forest && x % 21 === 0) {
      const height = 4 + Math.round(noise(x) * 12);
      ctx.fillRect(x, top - height, 8, height + 5);
      ctx.fillStyle = index === bossLevel ? "#a34137" : "#38436a";
      ctx.fillRect(x, top - height, 8, 1);
    }
  }
  return layer;
}

export function createLandscape(ctx: CanvasRenderingContext2D, width: number, floor: number) {
  function build(index: number) {
    const near = foreground(index);
    return {
      backdrop: panorama(index, width, Math.ceil(floor)),
      near,
      pattern: ctx.createPattern(near, "repeat-x")!,
      strip: track(index),
    };
  }
  const layers: ReturnType<typeof build>[] = [];
  return (index: number, scroll: number) => {
    const { backdrop, near, pattern, strip } = layers[index] ??= build(index);
    ctx.drawImage(backdrop, 0, 0);
    const offset = scroll * .1 % near.width;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha *= .68;
    ctx.translate(-offset, floor - near.height);
    ctx.fillStyle = pattern;
    ctx.fillRect(offset, 0, width, near.height);
    ctx.restore();
    const tile = strip.width / 2;
    for (let x = -(scroll % tile); x < width; x += tile) {
      ctx.drawImage(strip, x, floor - 3, tile, strip.height / 2);
    }
  };
}
