export const runnerX = 44;
export const bossHealth = 21;
export const blastCost = 15;
export const bossPhase = (hp: number) => hp > 14 ? 1 : hp > 7 ? 2 : 3;
export type Item = {
  kind: "bug" | "hopper" | "log" | "packet" | "heart" | "shield" | "magnet" | "drone" | "ice" |
    "lightning" | "gust" | "slick" | "icicle" | "avalanche" | "bolt" | "laser" | "missile" | "wall";
  hidden?: boolean;
  x: number;
  altitude: number;
  eta?: number;
  passed?: boolean;
  nearMiss?: boolean;
};

export function isPickup(item: Item) {
  return item.kind === "packet" || item.kind === "heart" || item.kind === "shield" || item.kind === "magnet";
}

export const levels = [
  { name: "Green Valley", speed: 145, gap: 1.83, route: ["bug", "hopper", "log", "double", "bug", "hopper", "log"],
    hint: "Jump over bouncing bugs and rolling logs." },
  { name: "Thunder Pass", speed: 172, gap: 1.64, route: ["drone", "lightning", "gust", "double", "bug", "drone", "gust", "lightning", "drone"],
    hint: "Jump the sparks. Stay low under drones." },
  { name: "Frozen Peak", speed: 196, gap: 1.55, route: ["ice", "icicle", "slick", "avalanche", "drone", "ice", "double", "icicle", "slick", "avalanche", "ice"],
    hint: "Jump twice over ice towers. Watch for falling ice." },
  { name: "The Overlord", speed: 190, gap: 1.52, route: [],
    hint: "Catch cyan packets to shoot. Blast breaks shields." },
] as const;

export const bossLevel = levels.length - 1;
export const bossX = (width: number) => Math.min(width - 46, 438);
export const minGap = 1.48;
export const maxSpeed = 238;

// Shuffle whole encounters, keeping each hazard and its safe packet path together.
export function course(index: number, difficulty = 0, endless = false) {
  const level = levels[index];
  const speed = Math.min(maxSpeed, (endless ? 174 : level.speed) + difficulty * 7);
  const gap = Math.max(minGap, (endless ? 1.65 : level.gap) - difficulty * .045);
  const bag = [...level.route];
  const items: Item[] = [];
  const count = bag.length;
  const cache = Math.random() < .18 ? Math.floor(Math.random() * (count - 1)) : -1;
  let previous = "";
  for (let i = 0; i < count; i++) {
    const choices = bag.filter(kind => kind !== previous);
    const pool = choices.length ? choices : bag;
    const kind = pool[Math.floor(Math.random() * pool.length)];
    bag.splice(bag.indexOf(kind), 1);
    previous = kind;
    const time = 2.4 + i * gap;
    const x = runnerX + speed * time;
    const hidden = index === 0 && Math.random() < .17;
    const trail = (heights: number[]) => heights.forEach((altitude, j) => {
      items.push({ kind: "packet", x: x + (j - 1) * 27, altitude, hidden });
    });
    switch (kind) {
      case "drone":
        items.push({ kind, x, altitude: 54 });
        trail([14, 14, 14]);
        break;
      case "ice":
        items.push({ kind, x, altitude: 0 });
        trail([92, 111, 103]);
        break;
      case "double":
        items.push({ kind: "bug", x, altitude: 0 }, { kind: "bug", x: x + 36, altitude: 0 });
        trail([55, 67, 64, 53]);
        break;
      case "avalanche":
        for (const offset of [0, 21, 42]) items.push({ kind, x: x + offset, altitude: 0 });
        trail([54, 65, 63, 49]);
        break;
      case "gust":
      case "slick":
        items.push({ kind, x: x - speed * .48, altitude: 0 }, { kind: "bug", x, altitude: 0 });
        trail([48, 64, 48]);
        break;
      default:
        items.push({ kind, x: kind === "log" ? runnerX + speed * time * logSpeed : x, altitude: 0 });
        trail(hidden ? [71, 92, 109, 100] : [49, 64, 49]);
    }
    if (i === cache) {
      for (const delay of [.53, .68, .83, .98]) {
        items.push({ kind: "packet", x: x + speed * delay, altitude: 14 });
      }
    } else if (i + 1 < count && Math.random() < .08) {
      items.push({ kind: "heart", x: x + speed * .78, altitude: 14 });
    } else if (i % 3 === 0 && i + 1 < count) {
      items.push({ kind: i % 6 === 0 ? "magnet" : "shield", x: x + speed * .8, altitude: 14 });
    }
  }
  return { items, speed, duration: 3.4 + (count - 1) * gap };
}

export const logSpeed = 1.14;
export const hazardHeight: Partial<Record<Item["kind"], number>> = {
  bug: 14, hopper: 14, log: 21, ice: 72, avalanche: 32, lightning: 24, icicle: 31, wall: 68,
};

// [altitude, delay] pairs are measured from the first impact, independent of screen width.
const attacks = {
  jump:  { bolts: [[11, 0]], packet: [65, 0] },
  low:   { bolts: [[51, 0], [84, .1]], packet: [14, 0] },
  burst: { bolts: [[11, 0], [11, .19], [11, .38]], packet: [65, .19] },
  gate:  { bolts: [[11, 0], [95, 0]], packet: [65, 0] },
  tower: { bolts: [[11, 0], [42, 0], [72, 0]], packet: [112, 0] },
  sweep: { bolts: [], lasers: [[10, 0], [10, .28]], packet: [64, .14] },
  roof:  { bolts: [[85, .1]], lasers: [[48, 0]], packet: [14, 0] },
  split: { bolts: [[11, 0], [11, .29]], lasers: [[93, .14]], packet: [64, .14] },
  surge: { bolts: [[11, 0], [72, .1]], lasers: [[43, .05]], packet: [112, .05] },
  seeker: { bolts: [], packet: [65, 0] },
  wall: { bolts: [], packet: [109, 0] },
};
type Attack = keyof typeof attacks;

const phases: Attack[][] = [
  ["jump", "low", "gate", "burst"],
  ["tower", "sweep", "burst", "roof", "gate", "seeker", "wall"],
  ["surge", "split", "tower", "roof", "sweep", "burst", "seeker", "wall"],
];

export function createBossDeck() {
  let bag: Attack[] = [];
  let previous: Attack | undefined;
  let phase = 0, heartCooldown = 0, volleys = 0;
  return (hp: number, missingHealth: boolean) => {
    const next = bossPhase(hp);
    if (!bag.length || next !== phase) bag = [...phases[next - 1]];
    phase = next;
    const choices = bag.filter(name => name !== previous);
    const name = choices[Math.floor(Math.random() * choices.length)];
    bag.splice(bag.indexOf(name), 1);
    previous = name;
    const attack = attacks[name];
    const volley: Item[] = [];
    function add(kind: Item["kind"], [altitude, delay]: number[]) {
      volley.push({ kind, altitude, eta: 1 + delay, x: 0 });
    }
    if (name === "seeker") add("missile", [14, 0]);
    if (name === "wall") add("wall", [0, 0]);
    for (const bolt of attack.bolts) add("bolt", bolt);
    if ("lasers" in attack) for (const laser of attack.lasers) add("laser", laser);
    add("packet", attack.packet);
    if (++volleys % 5 === 0) add(volleys % 10 ? "shield" : "magnet", [14, .78]);
    if (heartCooldown > 0) heartCooldown--;
    else if (missingHealth && Math.random() < .1) {
      // Follow the packet through the same safe gap.
      add("heart", [attack.packet[0], attack.packet[1] + .15]);
      heartCooldown = 5;
    }
    const gap = levels[bossLevel].gap - .19 * (next - 1) + Math.random() * .22;
    return { volley, gap };
  };
}

if (process.env.NODE_ENV === "development") {
  for (const [index, level] of levels.entries()) {
    console.assert(index === bossLevel || course(index).items.filter(item => !isPickup(item)).length >= level.route.length,
      "Each encounter needs an obstacle.");
  }
}
