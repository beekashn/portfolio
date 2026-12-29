import path from "node:path";
import sharp from "sharp";
import { pingSheet, pingSheets } from "@/lib/ping-sheets";
import { finishes } from "@/lib/ctf/endings";

// Bake the same frame grids at build time. No per-frame filters or client-side encoding.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return ["", ...finishes.map(e => e.id)].flatMap(skin =>
    pingSheets.map(name => ({ sheet: (skin ? skin + "-" : "") + name + ".webp" })));
}

// Map the original shell lighting to bronze shadows, polished gold and a narrow reflection.
const metal = [
  [0, 8, 11, 20], [65, 71, 40, 16], [115, 143, 76, 20], [160, 215, 138, 31],
  [186, 255, 208, 92], [199, 255, 233, 157], [214, 234, 155, 34],
  [239, 255, 201, 65], [250, 255, 226, 125], [255, 255, 248, 211],
];
const gold = Array.from({ length: 256 }, (_, light) => {
  const i = metal.findIndex(stop => stop[0] >= light);
  if (!i) return metal[0].slice(1);
  const a = metal[i - 1], b = metal[i];
  const mix = (light - a[0]) / (b[0] - a[0]);
  return a.slice(1).map((value, channel) => value + mix * (b[channel + 1] - value));
});

export async function GET(_request: Request, { params }: { params: Promise<{ sheet: string }> }) {
  const { sheet } = await params;
  const skin = finishes.find(e => sheet.startsWith(e.id + "-"));
  const tint = skin?.color.slice(1).match(/../g)?.map(pair => parseInt(pair,16));
  const name = pingSheets.find(item => (skin ? skin.id + "-" : "") + item + ".webp" === sheet);
  if (!name) return new Response(null, { status: 404 });
  const source = path.join(process.cwd(), "public", pingSheet(name));
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  if (channels !== 4 || (name.startsWith("guide") && (width % 9 || height % 20))) {
    throw new Error(`Unexpected Ping sprite layout for ${sheet}`);
  }
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    // Keep the dark visor, glowing cyan eyes and saturated accessory colors.
    const light = Math.round((r + 2 * g + b) / 4);
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    const amount = Math.min(1, (light - 40) / 52, (80 - chroma) / 42);
    if (amount <= 0) continue;
    for (let c = 0; c < 3; c++) {
      const color = tint ? light < 188 ? tint[c] * light / 188 :
        tint[c] + (255 - tint[c]) * (light - 188) / 85 : gold[light][c];
      data[i + c] = Math.round(data[i + c] + amount * (color - data[i + c]));
    }
  }
  const sprite = await sharp(data, { raw: { width, height, channels } }).webp({ quality: 91 }).toBuffer();
  return new Response(new Uint8Array(sprite), { headers: { "Content-Type": "image/webp" } });
}
