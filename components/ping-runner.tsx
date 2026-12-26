"use client";

import { useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Heart, Infinity as Endless, Lock, Pause, Play, Trophy, Volume2, VolumeX, X } from "lucide-react";
import { getLenis } from "@/lib/lenis";
import { cheatCode, notifyPing, pingPreference, savePingPreference, subscribeToPingPreferences } from "@/lib/ping";
import { createScene, drawPortrait, type Burst } from "./runner-scene";
import { blastCost, bossHealth, bossLevel, bossPhase, bossX, course, createBossDeck, hazardHeight, isPickup, levels, logSpeed, maxSpeed, minGap, runnerX, type Item } from "./runner-levels";
import { achievements, readProfile, runTime, saveProfile, skins, speedTarget, type Achievement, type Summary } from "./runner-progress";
import "./ping-runner.css";

const actions = { ready: "Start run", running: "Jump", paused: "Resume", over: "Retry level", won: "Play again" };
const melodies = [
  [330, 494, 659, 0, 587, 494, 392, 0, 294, 440, 587, 0, 494, 440, 392, 294],
  [147, 294, 349, 220, 147, 330, 349, 440, 131, 262, 311, 196, 147, 349, 330, 220],
  [392, 587, 784, 0, 988, 784, 0, 587, 370, 554, 740, 0, 880, 740, 554, 0],
  [110, 220, 165, 110, 131, 262, 165, 131, 98, 196, 147, 196, 104, 208, 156, 208],
];
const recordKey = "ping:runner-best";
const gravity = 720;
const impulse = 278;
const lives = 3;
const step = 1 / 60;
const dashRecharge = 3;
const blastRecharge = 4;
const magnetDuration = 6;

// Return more slowly than the course scrolls so a passed hazard stays behind Ping.
function dashOffset(age: number) {
  return Math.max(0, Math.min(age * 300, (.4 - age) * 100));
}

function countdown(seconds: number, dt: number, display: (value: number) => void) {
  const next = Math.max(0, seconds - dt);
  if (Math.ceil(next) !== Math.ceil(seconds)) display(Math.ceil(next));
  return next;
}

function packetMultiplier(streak: number) {
  return streak >= 10 ? 5 : streak >= 6 ? 3 : streak >= 3 ? 2 : 1;
}

function bossReply(hp: number, hearts: number, blastReady: boolean) {
  if (!hp) return hearts === 1 ? "One heart left and we beat the Overlord!" : "We beat the Overlord! I’m keeping the crown.";
  if (hp === 1) return "The Overlord had 1 HP! One more packet…";
  if (hp === 2 && blastReady) return "One more Blast would’ve beaten the Overlord!";
  if (!hearts && blastReady) return "Blast was ready! It clears enemy shots, too.";
  if (hp === bossHealth) return "Those cyan packets? My ammo against the Overlord.";
  return `We got the Overlord down to ${hp} HP. Rematch?`;
}

// Reserve both D keystrokes in GODMODE without delaying a normal dash.
function cheatPrefix(typed: string, key: string) {
  if (cheatCode.startsWith(typed + key)) return typed + key;
  return cheatCode.startsWith(key) ? key : "";
}

function retain<T>(list: T[], keep: (item: T) => boolean) {
  let count = 0;
  for (const item of list) {
    if (keep(item)) list[count++] = item;
  }
  list.length = count;
}

if (process.env.NODE_ENV === "development") {
  console.assert(!cheatPrefix("", "d") && !cheatPrefix("", "b") && [...cheatCode].reduce(cheatPrefix, "") === cheatCode,
    "Dash and Blast must stay available outside the immunity code.");
  console.assert(dashOffset(0) === 0 && dashOffset(.1) === 30 && dashOffset(.4) === 0, "Dash must return Ping to the starting lane.");
  console.assert([2, 3, 5, 6, 9, 10].map(packetMultiplier).join() === "1,2,2,3,3,5", "Check packet combo thresholds.");
  console.assert(bossReply(0, 1, true).includes("beat") && bossReply(1, 0, true).includes("1 HP") &&
    !bossReply(2, 0, false).includes("Blast"), "Prioritize wins and close calls, and only suggest a ready Blast.");
  console.assert(minGap > 3 * impulse / gravity, "Ping can land after a jump and a midair boost.");
  console.assert(maxSpeed * logSpeed * step < 14, "A physics step must not skip a hazard.");
}

function readBest() {
  try {
    const best = Number(localStorage.getItem(recordKey));
    if (Number.isSafeInteger(best) && best > 0) return best;
  } catch {
    // Storage may be disabled.
  }
  return 0;
}

export default function PingRunner({ onExit }: { onExit: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const finish = useEffectEvent(onExit);
  const [health, setHealth] = useState(lives);
  const [immune, setImmune] = useState(false);
  const [level, setLevel] = useState(0);
  const [boss, setBoss] = useState(bossHealth);
  const [tokens, setTokens] = useState(0);
  const [combo, setCombo] = useState(0);
  const [perfect, setPerfect] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const blast = useRef<HTMLButtonElement>(null);
  const dash = useRef<HTMLButtonElement>(null);
  const [dashCooldown, setDashCooldown] = useState(0);
  const [shield, setShield] = useState(false);
  const [magnet, setMagnet] = useState(0);
  const [progress, setProgress] = useState(0);
  const [intro, setIntro] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const portrait = useRef<HTMLCanvasElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const pause = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<keyof typeof actions>("ready");
  const score = useRef<HTMLElement>(null);
  const [best, setBest] = useState(readBest);
  const [profile, setProfile] = useState(readProfile);
  const initialProfile = useRef(profile);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [endless, setEndless] = useState(false);
  const [meters, setMeters] = useState(0);
  const distanceLabel = useRef<HTMLSpanElement>(null);
  const [dialogue, setDialogue] = useState("");
  const [corrupted, setCorrupted] = useState(false);
  const [guarded, setGuarded] = useState(false);
  const collection = useRef<HTMLDialogElement>(null);
  const switchMode = useRef<HTMLButtonElement>(null);
  const muted = useSyncExternalStore(subscribeToPingPreferences, () => pingPreference("muted"), () => true);
  const isBoss = level === bossLevel;
  const showProgress = phase === "running";
  const actionLabel = endless && phase === "over" ? "Retry Endless" : actions[phase];
  const result = phase === "over" || phase === "won";

  useLayoutEffect(() => {
    collection.current?.querySelectorAll("canvas").forEach((preview, i) => drawPortrait(preview, false, i));
  }, []);

  useLayoutEffect(() => {
    if (showProgress && portrait.current) drawPortrait(portrait.current, isBoss, profile.skin);
  }, [showProgress, isBoss, profile.skin]);

  useLayoutEffect(() => {
    const game = stage.current!;
    const control = play.current!;
    const blastButton = blast.current!;
    const dashButton = dash.current!;
    const pauseButton = pause.current!;
    const exitButton = exit.current!;
    const wardrobe = collection.current!;
    const modeButton = switchMode.current!;
    const player = { ...initialProfile.current, badges: [...initialProfile.current.badges] };
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = getLenis();
    const stopped = lenis?.isStopped;
    if (lenis) {
      lenis.scrollTo(0, { immediate: true, force: true });
      lenis.stop();
    } else window.scrollTo({ top: 0, behavior: "instant" });
    if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
    const background = document.querySelectorAll<HTMLElement>(
      '[data-site-header], .hero-frame, .hero-sky, .interactive-content > :not(#home), a[href="#main"]'
    );
    const interactive = Array.from(background).filter(element => !element.inert);
    interactive.forEach(element => { element.inert = true; });
    let scene = createScene(canvas.current!);
    let items: Item[] = [
      { kind: "bug", x: scene.width * .71, altitude: 0 },
      { kind: "packet", x: scene.width * .71, altitude: 62 },
    ];
    const bursts: Burst[] = [];
    let distance = 0, bonus = 0, elapsed = 0, nextShot = 0;
    let index = 0, hp = bossHealth, flash = 0, checkpoint = 0;
    let bank = 0, savedBank = 0, readyAt = 0;
    let streak = 0, bestStreak = 0, perfectUntil = 0;
    let previous = 0, speed = 0, duration = 0, difficulty = 0, round = 0;
    let infinite = false, started = false, collected = 0, dodges = 0, seconds = 0, blasts = 0;
    let hits = 0, levelHits = 0, displayedMeters = 0;
    let slide = 0, wind = 0, slow = 0, shock = 0;
    let barrier = 0, guardAt = 0, reboot = false, dialogueUntil = 0;
    let rewards: string[] = [];
    let finalHit: Item["kind"] | undefined;
    let newRecord = 0;
    let dashTime = 0, playerX = runnerX, magnetTime = 0, shielded = false;
    let nextAttack = createBossDeck();
    const shots: { age: number; x: number; y: number; damage: number }[] = [];
    let elevation = 0, velocity = 0, jumps = 0, hearts = lives, hurt = 0;
    let invincible = false, typed = "";
    let running = false, paused = false, frame = 0, last = 0, victory = 0;
    let reveal = reduced ? 1 : 0, leaving = false;
    let audio: AudioContext | undefined;
    let noise: AudioBuffer | undefined;
    const tones = new Map<string, AudioBuffer>();
    let accumulator = 0, displayedScore = 0, displayedProgress = 0, displayedCooldown = 0;
    let sampleStart = 0, frames = 0;

    function draw() {
      const points = Math.floor(distance / 10) + bonus;
      if (points !== displayedScore) {
        displayedScore = points;
        score.current!.textContent = String(points).padStart(5, "0");
      }
      scene.draw({ distance, playerX, elevation, shielded, magnetTime, items, bursts, hurt, reveal, index, elapsed, hp, flash, shots, nextShot,
        previous, skin: player.skin, barrier, reboot, shock, velocity, dashing: dashTime > dashRecharge - .4 });
    }

    function partingLine() {
      if (infinite) return `${Math.floor(distance / 10)} m in Endless! My little legs need a break.`;
      if (index === bossLevel) return bossReply(hp, hearts, bank >= blastCost && elapsed >= readyAt);
      if (newRecord) return `${newRecord} points! You just beat your best.`;
      if (bestStreak >= 10) return `${bestStreak} packets in a row! I lost count at ten.`;
      if (finalHit === "ice") return "That ice tower got us. Jump again midair!";
      if (finalHit === "avalanche") return "A whole avalanche! Save Dash for the snowballs.";
      if (finalHit === "icicle") return "See that red marker? Jump as the ice lands.";
      if (finalHit === "lightning") return "Next time, jump the spark after the strike.";
      if (finalHit === "log" || finalHit === "hopper") return "Those move fast. Let’s jump a little earlier!";
      if (finalHit === "drone") return "That drone got us. Let’s stay low next time.";
      if (finalHit === "bug") return "That bug owes me a heart. Dash through it next time!";
      if (!distance && !index) return "Just a peek? I’ll keep it our secret.";
      if (invincible) return "I could get used to those unbreakable hearts.";
      if (index) return `You got me to ${levels[index].name}! Thanks for the lift.`;
      return bank ? `${bank} ${bank === 1 ? "packet" : "packets"} from ${levels[index].name}. A little souvenir!` : "Back so soon? I was just warming up!";
    }

    function returnHome() {
      finish();
      notifyPing("home", partingLine());
    }

    function transition() {
      const now = performance.now();
      reveal = Math.min(1, Math.max(0, reveal + (now - last) / (leaving ? -850 : 1650)));
      last = now;
      draw();
      if (leaving && reveal === 0) {
        returnHome();
      } else if (leaving || reveal < 1) frame = requestAnimationFrame(transition);
    }

    function leave() {
      if (leaving) return;
      if (running || paused) saveScore();
      running = paused = false;
      leaving = true;
      game.dataset.leaving = "";
      cancelAnimationFrame(frame);
      if (reduced) returnHome();
      else {
        last = performance.now();
        transition();
      }
    }

    function tone(hz: number, duration = .09, volume = .016) {
      if (!hz || !audio || pingPreference("muted")) return;
      const key = `${hz}/${duration}/${volume}`;
      let buffer = tones.get(key);
      if (!buffer) {
        const rate = audio.sampleRate;
        buffer = audio.createBuffer(1, Math.ceil(rate * duration), rate);
        const samples = buffer.getChannelData(0);
        const decay = (.0001 / volume) ** (1 / samples.length);
        for (let i = 0; i < samples.length; i++) {
          samples[i] = (i * hz / rate) % 1 < .5 ? volume : -volume;
          volume *= decay;
        }
        tones.set(key, buffer);
      }
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      source.start();
    }

    function enableSound() {
      if (pingPreference("muted")) {
        void audio?.suspend().catch(() => {});
        return;
      }
      try {
        audio ??= new AudioContext();
        if (audio.state === "suspended") void audio.resume().catch(() => {});
      } catch {
        // Browsers can block Web Audio.
      }
    }

    function ambience(thunder: boolean) {
      if (!audio || pingPreference("muted")) return;
      if (!noise) {
        noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
      const now = audio.currentTime;
      source.buffer = noise;
      filter.frequency.value = thunder ? 160 : 670;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(thunder ? .21 : .047, now + (thunder ? .06 : .65));
      gain.gain.linearRampToValueAtTime(0, now + 1.96);
      source.connect(filter).connect(gain).connect(audio.destination);
      source.start();
    }

    function persist() {
      if (infinite) player.distance = Math.max(player.distance, Math.floor(distance / 10));
      saveProfile(player);
      setProfile({ ...player, badges: [...player.badges] });
    }

    function earn(name: Achievement) {
      if (player.badges.includes(name)) return;
      player.badges.push(name);
      rewards.push(name);
    }

    function collect() {
      setTokens(++bank);
      collected++;
      player.packets++;
      if (player.packets >= 100) earn("Packet Hunter");
      const unlocked = skins.find(skin => skin.cost === player.packets);
      if (unlocked) rewards.push(unlocked.name + " skin");
    }

    function results(won: boolean) {
      if (infinite) setMeters(Math.floor(distance / 10));
      if (won) {
        if (!player.endless) rewards.push("Endless mode");
        player.endless = true;
        if (!levelHits) earn("Untouchable");
        if (hearts === 1) earn("Close Call");
        if (!blasts) earn("Against All Odds");
        if (!hits) earn("Flawless");
        if (seconds < speedTarget) earn("Speed Demon");
      }
      saveScore();
      setSummary({ points: Math.floor(distance / 10) + bonus, packets: collected,
        seconds, dodges, streak: bestStreak, rewards: [...rewards] });
    }

    function saveScore() {
      persist();
      if (infinite) return;
      const points = Math.floor(distance / 10) + bonus;
      const previousBest = readBest();
      if (points <= previousBest) return;
      if (previousBest) newRecord = points;
      setBest(previous => Math.max(previous, points));
      try {
        localStorage.setItem(recordKey, String(points));
      } catch {
        // Keep the record in memory while the arcade is open.
      }
    }

    function burst(x: number, y: number, color: string, landing = false) {
      if (!reduced) bursts.push({ x, y, color, age: 0, landing });
    }

    function incomingDamage() {
      return shots.reduce((total, shot) => total + shot.damage, 0);
    }

    function startDash() {
      if (!running || !hp || dashTime > 0) return;
      dashTime = dashRecharge;
      setDashCooldown(dashTime);
      burst(playerX + 12, elevation + 14, "#82fffc");
      tone(740, .18, .026);
      control.focus({ preventScroll: true });
    }

    function fireBlast() {
      if (!running || index !== bossLevel || hp <= incomingDamage() || bank < blastCost || elapsed < readyAt) return;
      bank -= blastCost;
      blasts++;
      shock = reduced ? 0 : .42;
      barrier = 0;
      setGuarded(false);
      setTokens(bank);
      readyAt = elapsed + blastRecharge;
      displayedCooldown = blastRecharge;
      setCooldown(displayedCooldown);
      retain(items, item => {
        if (isPickup(item)) return true;
        burst(item.x + 8, item.altitude, "#ffe688");
        return false;
      });
      shots.push({ age: 0, x: playerX + 12, y: elevation + 14, damage: 2 });
      tone(1320, .32, .036);
      control.focus({ preventScroll: true });
    }

    function resetCombo() {
      if (!streak) return;
      streak = 0;
      setCombo(0);
    }

    function say(line: string, time = 1.8) {
      setDialogue(line);
      dialogueUntil = elapsed + time;
    }

    function startLevel(next: number, fresh = false) {
      previous = fresh ? next : index;
      index = next;
      const route = course(index, infinite ? round : difficulty, infinite);
      items = route.items;
      speed = route.speed;
      duration = route.duration;
      bursts.length = shots.length = 0;
      savedBank = bank;
      setTokens(bank);
      slide = wind = slow = shock = barrier = levelHits = 0;
      guardAt = 7;
      reboot = false;
      setGuarded(false);
      setCorrupted(false);
      if (index === bossLevel) nextAttack = createBossDeck();
      readyAt = index === bossLevel ? 2 : 0;
      displayedCooldown = readyAt;
      setCooldown(displayedCooldown);
      perfectUntil = 0;
      setPerfect(false);
      playerX = runnerX;
      dashTime = magnetTime = 0;
      shielded = false;
      setDashCooldown(0);
      setMagnet(0);
      setShield(false);
      elapsed = elevation = velocity = jumps = hurt = flash = victory = 0;
      nextShot = 2;
      hp = bossHealth;
      if (!infinite) hearts = Math.min(lives, hearts + 1);
      checkpoint = Math.floor(distance / 10) + bonus;
      setLevel(index);
      setIntro(true);
      displayedProgress = 0;
      setProgress(displayedProgress);
      setBoss(hp);
      setHealth(hearts);
      say(index === bossLevel ? "Another little machine?" : "");
      tone(index === bossLevel ? 165 : 784, .38);
    }

    function tick(now: number) {
      // Catch up after a slow frame without replaying an entire stalled tab.
      accumulator += Math.max(0, Math.min((now - last) / 1000, .1));
      last = now;
      if (accumulator >= step) {
        while (running && accumulator >= step) {
          simulate(step);
          accumulator -= step;
        }
        frames++;
        if (now - sampleStart >= 1000) {
          if (frames < 45) scene.reduceResolution();
          frames = 0;
          sampleStart = now;
        }
        draw();
      }
      if (running) frame = requestAnimationFrame(tick);
    }

    function simulate(dt: number) {
      if (hp) seconds += dt;
      if (slow > 0) {
        slow -= dt;
        dt *= .48;
      }
      shock = Math.max(0, shock - dt);
      retain(bursts, particle => {
        particle.age += dt;
        return particle.age < .32;
      });
      if (!hp) {
        const chime = Math.floor(victory / .14);
        victory += dt;
        if (chime < 4 && Math.floor(victory / .14) > chime) {
          tone([659, 784, 988, 1318][chime], .35, .03);
          burst(bossX(scene.width) - 24 + chime * 14, chime % 2 ? 106 : 132, chime % 2 ? "#ffe688" : "#82fffc");
        }
        if (victory >= 1.4) {
          running = false;
          setPhase("won");
        }
        return;
      }
      const fightingBoss = index === bossLevel;
      const travel = dt * speed;
      distance += travel;
      if (infinite && Math.floor(distance / 10) !== displayedMeters) {
        displayedMeters = Math.floor(distance / 10);
        if (distanceLabel.current) distanceLabel.current.textContent = displayedMeters + " m";
      }
      const intensity = fightingBoss ? (reboot ? 4 : bossPhase(hp)) : 0;
      const beatRate = fightingBoss ? 5 + intensity : [5, 6, 4.5][index];
      const beat = Math.floor(elapsed * beatRate);
      elapsed += dt;
      if (dialogueUntil && elapsed >= dialogueUntil) {
        dialogueUntil = 0;
        setDialogue("");
      }
      slide = Math.max(0, slide - dt);
      wind = Math.max(0, wind - dt);
      if (dashTime > 0) {
        dashTime = countdown(dashTime, dt, setDashCooldown);
      }
      const dashing = dashTime > dashRecharge - .4;
      playerX = runnerX + (dashing ? dashOffset(dashRecharge - dashTime) :
        Math.sin(slide * Math.PI) * 16 - Math.sin(wind * Math.PI) * 13);
      if (magnetTime > 0) magnetTime = countdown(magnetTime, dt, setMagnet);
      if (perfectUntil && elapsed >= perfectUntil) {
        perfectUntil = 0;
        setPerfect(false);
      }
      if (elapsed >= 1.8 && elapsed - dt < 1.8) setIntro(false);
      if (beat !== Math.floor(elapsed * beatRate)) {
        const melody = melodies[index];
        tone(melody[beat % melody.length], .15, .009);
        if (intensity >= 2 && beat % (intensity === 2 ? 4 : 2) === 0) tone(65, .19, .017);
        if (index === 2 && beat % 10 === 0) ambience(false);
      }
      if (index === 1 && elapsed % 5.8 >= 2.6 && (elapsed - dt) % 5.8 < 2.6) ambience(true);
      flash = Math.max(0, flash - dt);
      hurt = Math.max(0, hurt - dt);
      if (jumps) {
        elevation += velocity * dt - gravity * dt * dt / 2;
        velocity -= gravity * dt;
        if (elevation <= 0) {
          elevation = velocity = jumps = 0;
          burst(playerX + 10, 1, index === 2 ? "#d8faff" : "#ebcc9c", true);
        }
      }
      if (fightingBoss) {
        if (barrier > 0) {
          barrier = Math.max(0, barrier - dt);
          if (!barrier) setGuarded(false);
        } else if (elapsed >= guardAt && !shots.length) {
          barrier = 1.9;
          guardAt = elapsed + 10;
          setGuarded(true);
          say("Shields up. Try your Blast.");
        }
        const remaining = Math.max(0, Math.ceil(readyAt - elapsed));
        if (remaining !== displayedCooldown) {
          displayedCooldown = remaining;
          setCooldown(remaining);
        }
        if (elapsed >= nextShot && hp > incomingDamage()) {
          const { volley, gap } = nextAttack(hp, hearts < lives);
          items.push(...volley);
          // Leave time to land after a double jump, even during the reboot.
          const high = volley.some(item => item.kind === "wall" || (item.kind === "packet" && item.altitude > 90));
          nextShot = elapsed + Math.max(high ? 1.3 : 1, reboot ? gap * .9 : gap);
          tone(volley.some(item => item.kind === "laser") ? 110 : 196, .2);
        }
        retain(shots, shot => {
          shot.age += dt;
          if (shot.age < .34) return true;
          if (barrier > 0 && shot.damage === 1) {
            burst(bossX(scene.width) - 24, 116, "#97b7ff");
            tone(165);
            return false;
          }
          flash = .2;
          const before = hp;
          hp = Math.max(0, hp - shot.damage);
          if (before > 10 && hp <= 10) say("You’re becoming annoying.");
          if (before > 4 && hp <= 4) say("Enough. No more games.");
          setBoss(hp);
          burst(bossX(scene.width), 116, "#ffe688");
          tone(330, .25);
          return false;
        });
      } else {
        const percent = Math.min(100, Math.floor(elapsed / duration * 100));
        if (percent !== displayedProgress) {
          displayedProgress = percent;
          setProgress(percent);
        }
        if (elapsed >= duration) {
          bonus += 200;
          if (!levelHits) earn("Untouchable");
          persist();
          if (infinite) {
            round++;
            startLevel((index + 1 + Math.floor(Math.random() * (bossLevel - 1))) % bossLevel);
          } else {
            difficulty = Math.min(2, Math.max(-2, difficulty + (levelHits === 0 ? 1 : -1)));
            startLevel(index + 1);
          }
          return;
        }
      }
      let pendingPacket = false;
      retain(items, item => {
        if (item.eta !== undefined) {
          item.eta -= dt;
          item.x = runnerX + 4 + (bossX(scene.width) - runnerX - 12) * item.eta;
          if (item.kind === "missile" && item.eta > .64) {
            item.altitude = elevation > 22 ? Math.min(110, elevation + 14) : 14;
          }
        } else item.x -= travel * (item.kind === "log" ? logSpeed : 1);
        if (item.passed) return item.x >= -28;
        if (item.kind === "hopper") item.altitude = 17 * Math.abs(Math.sin(elapsed * 5));
        if (item.kind === "icicle") item.altitude = Math.min(132, Math.max(0, (item.x - runnerX - 24) / speed * 260));
        if (item.hidden && item.x < runnerX + speed * .95) item.hidden = false;
        const laser = item.kind === "laser";
        const attracted = magnetTime > 0 && item.kind === "packet" && item.x < playerX + 110;
        if (attracted) {
          item.altitude += (elevation + 14 - item.altitude) * Math.min(1, dt * 18);
        }
        if (laser ? item.eta! > .075 : item.x + 2 >= playerX + 21) return true;
        if (laser ? item.eta! < -.075 : item.x + 16 <= playerX + 4) {
          item.passed = true;
          if (item.kind === "packet") resetCombo();
          if (item.nearMiss && !perfectUntil && !hurt && !invincible && !dashing && hp) {
            perfectUntil = elapsed + .8;
            dodges++;
            if (hearts === 1 && !reduced) slow = .34;
            setPerfect(true);
            collect();
            burst(runnerX + 12, elevation + 14, "#ffe688");
            tone(1760, .22);
          }
          return !laser && item.x >= -28;
        }
        if (item.kind === "gust" || item.kind === "slick") {
          if (!dashing && (item.kind === "gust" || !jumps)) {
            if (item.kind === "gust") {
              wind = 1;
              ambience(false);
            } else slide = 1;
          }
          item.passed = true;
          return true;
        }
        if (isPickup(item)) {
          // Adjacent pickup windows overlap briefly. Resolve the earlier packet first.
          if (item.kind === "packet" && pendingPacket) return true;
          if (!attracted && Math.abs(item.altitude - (elevation + 14)) > 19) {
            if (item.kind === "packet") pendingPacket = true;
            return true;
          }
          if (item.kind === "shield" || item.kind === "magnet") {
            if (item.kind === "shield") {
              shielded = true;
              setShield(true);
            } else {
              magnetTime = magnetDuration;
              setMagnet(magnetTime);
            }
            burst(item.x + 8, item.altitude, item.kind === "shield" ? "#ffe688" : "#ddaaff");
            tone(1175, .32);
            return false;
          }
          if (item.kind === "heart") {
            if (hearts > 0 && hearts < lives) {
              setHealth(++hearts);
              burst(item.x + 8, item.altitude, "#ff95b8");
              tone(1568, .38);
            }
            return false;
          }
          if (fightingBoss && hp > incomingDamage()) shots.push({ age: 0, x: playerX + 12, y: elevation + 14, damage: 1 });
          collect();
          setCombo(++streak);
          bestStreak = Math.max(bestStreak, streak);
          bonus += 25 * packetMultiplier(streak);
          burst(item.x + 8, item.altitude, "#82fffc");
          tone(attracted ? 1318 : 880 + Math.round(item.altitude) * 4, .16);
          if (streak === 3 || streak === 6 || streak === 10) tone(660 * packetMultiplier(streak), .25, .012);
          return false;
        }
        const height = hazardHeight[item.kind];
        const clearance = height === undefined ? Math.abs(item.altitude - (elevation + 14)) - 19 :
          elevation - item.altitude - height;
        if (invincible || hurt || dashing || !hp) {
          item.nearMiss = false;
          return true;
        }
        if (clearance < 0) {
          if (shielded) {
            shielded = false;
            setShield(false);
            hurt = .45;
            burst(playerX + 12, elevation + 14, "#ffe688");
            tone(392, .24);
            return false;
          }
          resetCombo();
          hurt = fightingBoss ? .78 : 1.25;
          hits++;
          levelHits++;
          setHealth(--hearts);
          if (!hearts) finalHit = item.kind;
          burst(runnerX + 12, elevation + 13, "#ff657b");
          tone(98, .36, .04);
          return false;
        }
        if (jumps && clearance < 6 && item.nearMiss !== false) item.nearMiss = true;
        return true;
      });
      if (!hp) {
        items.length = 0;
        shots.length = 0;
        if (!reboot && Math.random() < .2) {
          reboot = true;
          setCorrupted(true);
          hp = 4;
          setBoss(hp);
          nextShot = elapsed + 2;
          guardAt = elapsed + 8;
          say("SYSTEM REBOOTING…", 2);
          tone(83, .6, .028);
          return;
        }
        bonus += 1000;
        say("How… could a little bot…?");
        tone(523, .35, .03);
        results(true);
      }
      if (!hearts) {
        running = false;
        results(false);
        setPhase("over");
        return;
      }
    }

    function action() {
      if (leaving || wardrobe.open) return;
      if (running) {
        if (hp && jumps < 2) {
          if (jumps) burst(playerX + 12, elevation, "#ffdb88");
          velocity = impulse;
          jumps++;
          tone(jumps === 1 ? 660 : 900, .13);
        }
        return;
      }
      cancelAnimationFrame(frame);
      reveal = 1;
      enableSound();
      if (!paused) {
        resetCombo();
        if (!started || !hp || infinite) {
          index = infinite ? Math.floor(Math.random() * bossLevel) : 0;
          checkpoint = savedBank = difficulty = round = 0;
          collected = dodges = seconds = blasts = hits = bestStreak = 0;
          displayedMeters = 0;
          setMeters(0);
        } else difficulty = Math.max(-2, difficulty - 1);
        started = true;
        rewards = [];
        setSummary(null);
        newRecord = 0;
        finalHit = undefined;
        bank = savedBank;
        distance = 0;
        bonus = checkpoint;
        hearts = lives;
        startLevel(index, true);
      } else tone(523);
      paused = false;
      running = true;
      setPhase("running");
      accumulator = 0;
      draw();
      frames = 0;
      last = sampleStart = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function changeMode() {
      if (!player.endless || running || paused || leaving) return;
      infinite = !infinite;
      setEndless(infinite);
      started = false;
      control.focus({ preventScroll: true });
      action();
    }

    function equip(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>("button[data-skin]");
      if (!button) return;
      const id = Number(button.dataset.skin);
      if (!skins[id] || player.packets < skins[id].cost) return;
      player.skin = id;
      persist();
      draw();
    }

    function pauseGame() {
      if (!running || !hp) return;
      cancelAnimationFrame(frame);
      running = false;
      paused = true;
      persist();
      void audio?.suspend().catch(() => {});
      setPhase("paused");
      control.focus({ preventScroll: true });
    }

    function keyboard(event: KeyboardEvent) {
      if (wardrobe.open || leaving) return;
      if (event.key === "Escape") {
        event.preventDefault();
        leave();
        return;
      }
      if (!event.repeat && !event.isComposing && !event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1) {
        const key = event.key.toLowerCase();
        typed = cheatPrefix(typed, key);
        if (typed === cheatCode) {
          typed = "";
          invincible = !invincible;
          setImmune(invincible);
          if (invincible) {
            hurt = 0;
            earn("Cheater Detected");
            persist();
          }
          tone(invincible ? 1047 : 523, .28);
          return;
        }
        if (typed) return;
        if (key === "d") return startDash();
        if (key === "b") return fireBlast();
      }
      if (event.target !== control && event.key !== "ArrowUp") return;
      if (event.key !== " " && event.key !== "ArrowUp" && event.key !== "Enter") return;
      event.preventDefault();
      if (!event.repeat) {
        control.focus({ preventScroll: true });
        action();
      }
    }

    const resize = new ResizeObserver(() => {
      if (!game.clientWidth || !game.clientHeight ||
          (game.clientWidth === scene.cssWidth && game.clientHeight === scene.cssHeight)) return;
      const previous = scene.width;
      scene = createScene(canvas.current!);
      if (!distance && !running && !paused) for (const item of items) item.x *= scene.width / previous;
      draw();
    });
    resize.observe(game);
    last = performance.now();
    transition();
    control.focus({ preventScroll: true });
    control.addEventListener("click", action);
    modeButton.addEventListener("click", changeMode);
    wardrobe.addEventListener("click", equip);
    game.addEventListener("keydown", keyboard);
    blastButton.addEventListener("click", fireBlast);
    dashButton.addEventListener("click", startDash);
    pauseButton.addEventListener("click", pauseGame);
    exitButton.addEventListener("click", leave);
    window.addEventListener("blur", pauseGame);
    const unsubscribe = subscribeToPingPreferences(() => { if (running) enableSound(); });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      if (running || paused) saveScore();
      void audio?.close();
      unsubscribe();
      control.removeEventListener("click", action);
      modeButton.removeEventListener("click", changeMode);
      wardrobe.removeEventListener("click", equip);
      game.removeEventListener("keydown", keyboard);
      blastButton.removeEventListener("click", fireBlast);
      dashButton.removeEventListener("click", startDash);
      pauseButton.removeEventListener("click", pauseGame);
      exitButton.removeEventListener("click", leave);
      window.removeEventListener("blur", pauseGame);
      interactive.forEach(element => { element.inert = false; });
      if (!stopped) lenis?.start();
      document.getElementById("main")?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div id="ping-runner" ref={stage} role="region" aria-label="Ping Runner" data-phase={phase}
      data-lenis-prevent data-no-click-spark onKeyDown={event => event.stopPropagation()}>
      <button type="button" className="runner-stage" ref={play} aria-keyshortcuts="Space ArrowUp"
        aria-label={actionLabel} aria-describedby={result ? "runner-help runner-summary" : "runner-help"}>
        <canvas ref={canvas} aria-hidden="true" />
        {phase === "running" && intro && (
          <span className="runner-level-intro">{endless ? "Endless" : isBoss ? "Final Boss" : "Level " + (level + 1)} · {levels[level].name}</span>
        )}
        {phase === "running" && dialogue && <span className="runner-dialogue">{dialogue}</span>}
        {phase !== "running" && (
          <span className="runner-intro">
            {phase === "ready" ? <span className="runner-title">Ping Runner</span> :
              <span className="runner-result">{phase === "won" ? "You won!" : phase === "over" ? "Out of lives" : "Paused"}</span>}
            {result && summary && (
              <span id="runner-summary">
                <span className="runner-numbers">
                  <span><b>{summary.points}</b>Score</span>
                  <span><b>{summary.packets}</b>Packets</span>
                  <span><b>{summary.streak}</b>Best streak</span>
                  <span><b>{summary.dodges}</b>Perfect dodges</span>
                  <span><b>{runTime(summary.seconds)}</b>Time</span>
                </span>
                {summary.rewards.length > 0 && <span className="runner-unlocked">Unlocked · {summary.rewards.join(" · ")}</span>}
              </span>
            )}
            <span className="runner-action"><Play size={18} fill="currentColor" aria-hidden="true" />{actionLabel}</span>
          </span>
        )}
      </button>
      <div className="runner-hud">
        <div className="runner-lives" role="img" aria-label={health + " lives remaining"}>
          {Array.from({ length: lives }, (_, i) => (
            <Heart key={i} aria-hidden="true" fill={i < health ? "currentColor" : "none"} />
          ))}
          {immune && <span>Immune</span>}
        </div>
        <div className="runner-score">Score <b ref={score}>00000</b></div>
        {phase === "running" || phase === "paused" ?
          <div className="runner-score">Packets <b>{tokens}</b></div> :
          <div className="runner-score">Best <b>{endless ? profile.distance + " m" : best.toString().padStart(5, "0")}</b></div>}
        <div className="runner-controls">
          <button type="button" ref={pause} aria-label="Pause game" disabled={phase !== "running"}><Pause /></button>
          <button type="button" aria-label={muted ? "Unmute sounds" : "Mute sounds"} onClick={() => {
            savePingPreference("muted", !muted);
            play.current?.focus({ preventScroll: true });
          }}>{muted ? <VolumeX /> : <Volume2 />}</button>
          <button type="button" ref={exit} aria-label="Exit arcade" title="Exit arcade (Esc)"><X /></button>
        </div>
        {phase === "running" && !intro && !dialogue && (
          <div className="runner-reward">
            <div className="runner-powers" role="status">
              {shield && <span>Shield</span>}
              {magnet > 0 && <span className="runner-magnet">Magnet <span aria-hidden="true">{magnet}s</span></span>}
            </div>
            {combo >= 2 && !perfect && <span>{combo} in a row </span>}
            <b role="status">{perfect ? "Perfect dodge · +1 packet" :
              combo >= 3 ? "×" + packetMultiplier(combo) + " points" : ""}</b>
          </div>
        )}
      </div>
      <span className="sr-only" role="status">{actionLabel}. {levels[level].name}. {health} lives. {immune && "Immune to damage."} {phase === "running" && dialogue}</span>
      <div className="runner-footer">
        <div id="runner-help">
          {phase === "ready" ? "Tap or press Space to jump. Jump again to boost." :
            phase === "paused" ? "D to dash · B to blast · Space to resume" :
            phase === "won" ? `${levels[bossLevel].name} defeated! +1,000 points` :
            phase === "over" ? (endless ? `Endless · ${meters} m` : levels[level].name) : (
              <>
                <span className="runner-stats">
                  <canvas ref={portrait} className="runner-portrait" width={172} height={152} aria-hidden="true" />
                  <span className="runner-progress">
                    <strong>{levels[level].name}</strong>
                    <small>{endless ? "Endless" : isBoss ? (guarded ? "Shield" : corrupted ? "Reboot" : `Phase ${bossPhase(boss)}`) : `Level ${level + 1} of ${bossLevel}`}</small>
                    {endless ? <span ref={distanceLabel}>{meters} m</span> :
                      <span>{isBoss ? `${boss} HP` : `${progress}%`}</span>}
                    <progress className={isBoss ? "boss-health" : undefined} aria-label={isBoss ? "Boss health" : "Level progress"}
                      max={isBoss ? (corrupted ? 4 : bossHealth) : 100} value={isBoss ? boss : progress} />
                  </span>
                </span>
                <span className="runner-hint">{isBoss && guarded ? "Shield active. Use Blast to break it." : levels[level].hint}</span>
              </>
            )}
        </div>
        <div className="runner-options" hidden={phase === "running"}>
          <button type="button" onClick={() => collection.current?.showModal()} aria-haspopup="dialog">
            <Trophy size={18} /> Collection
          </button>
          <button type="button" ref={switchMode} hidden={!profile.endless || phase === "paused"}>
            {endless ? <Play size={17} /> : <Endless size={20} />}{endless ? "Campaign" : "Endless"}
          </button>
        </div>
        <button type="button" ref={dash} title="Dash (D)" aria-keyshortcuts="D"
          hidden={phase !== "running" || !boss} disabled={dashCooldown > 0}
          aria-label={dashCooldown ? `Dash ready in ${dashCooldown} seconds` : "Dash through hazards"}>
          <kbd>D</kbd>
          <span>Dash <small>{dashCooldown ? `${dashCooldown}s` : "Ready"}</small></span>
          <span className="runner-charge" aria-hidden="true" style={{ backgroundSize: `${100 * (1 - dashCooldown / dashRecharge)}% 100%` }} />
        </button>
        <button type="button" ref={blast} className="runner-blast" title="Blast (B)" aria-keyshortcuts="B"
          hidden={!isBoss || phase !== "running" || !boss}
          disabled={tokens < blastCost || cooldown > 0}
          aria-label={`Blast for ${blastCost} packets. Clear attacks and deal two damage. ${cooldown ? cooldown + " seconds remaining." : ""}`}>
          <kbd>B</kbd>
          <span>Blast <small>{cooldown ? `${cooldown}s` : tokens < blastCost ? `${tokens} / ${blastCost}` : `${blastCost} packets`}</small></span>
          <span className="runner-charge" aria-hidden="true" style={{ backgroundSize: `${100 * Math.min(tokens / blastCost, 1 - cooldown / blastRecharge)}% 100%` }} />
        </button>
      </div>
      <dialog ref={collection} className="runner-collection" aria-labelledby="runner-collection-title" data-lenis-prevent>
        <header>
          <h2 id="runner-collection-title">Collection</h2>
          <button type="button" aria-label="Close collection" onClick={() => collection.current?.close()}><X /></button>
        </header>
        <p>{profile.packets} lifetime packets · {profile.endless ? `Endless best ${profile.distance} m` : "Beat the Overlord to unlock Endless."}</p>
        <h3>Ping skins</h3>
        <div className="runner-skins">
          {skins.map((skin, id) => (
            <button key={skin.name} type="button" data-skin={id} disabled={profile.packets < skin.cost}
              aria-pressed={profile.skin === id}>
              <canvas width={86} height={76} aria-hidden="true" />
              {skin.name}
              <small>{profile.packets < skin.cost ? <><Lock size={12} /> {skin.cost}</> : profile.skin === id ? "Equipped" : "Equip"}</small>
            </button>
          ))}
        </div>
        <h3>Achievements · {profile.badges.length}/{Object.keys(achievements).length}</h3>
        <ul>
          {(Object.keys(achievements) as Achievement[]).map(name => (
            <li key={name}>
              {profile.badges.includes(name) ? <Check aria-label="Unlocked" size={18} /> : <Lock aria-label="Locked" size={15} />}
              <strong>{name}</strong><span>{achievements[name]}</span>
            </li>
          ))}
        </ul>
      </dialog>
    </div>
  );
}
