import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowLeft } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LetterButton, VaultLetter } from "@/components/vault-letter";
import { VaultArrival } from "./vault-arrival";
import { VaultRewards } from "./vault-rewards";
import { loadVault } from "@/lib/hunt-progress";
import VaultSession from "./vault-session";
import "./vault.css";

export const dynamic = "force-dynamic";

// Share one access check per request so the title cannot reveal a locked Vault.
const readVault = cache(() => loadVault(true));

export async function generateMetadata(): Promise<Metadata> {
  const vault = await readVault();
  return {
    title: vault instanceof Response ? undefined : "The Vault · Operation Lost Ping",
    robots: { index: false, follow: false },
    alternates: { canonical: null },
  };
}

export default async function Vault() {
  const vault = await readVault();
  if (vault instanceof Response) {
    if (vault.status === 401 || vault.status === 403) notFound();
    return (
      <main className="vault vault-frame grid min-h-svh content-center gap-5">
        <h1 className="text-(length:--text-section)">Connection lost</h1>
        <p>Ping couldn’t verify your progress. Reload this page or return to your missions.</p>
        <a className="vault-back" href="/#hunt"><ArrowLeft size={16} /> Back to missions</a>
      </main>
    );
  }
  const { username, xp, completedAt, memories } = vault;
  const completionDate = (month: "short" | "long") => new Date(completedAt).toLocaleDateString("en-GB", {
    timeZone: "Asia/Kathmandu", day: "numeric", month, year: "numeric",
  });
  const date = completionDate("short");
  return (
    <VaultSession username={username} completedAt={completedAt} initialGolden={vault.golden}>
      <header className="vault-frame flex items-center gap-3">
        <Link href="/" className="vault-brand" aria-label="Bikash Basaula, portfolio">
          <Image src="/images/portraits/bikash-avatar.webp" alt="" width={28} height={28}
            className="rounded-full outline outline-offset-2 outline-border-strong" />
          <span>Bikash<span className="max-[27rem]:hidden"> Basaula</span><span className="text-signal-foreground">.</span></span>
        </Link>
        <VaultArrival />
        <a className="vault-back vault-exit" href="/#hunt" aria-label="Back to missions">
          <ArrowLeft size={16} /> <span>Back to missions</span>
        </a>
        <span className="h-5 w-px bg-border-strong" aria-hidden="true" />
        <ThemeToggle />
      </header>

      <section id="orbit" className="vault-orbit" aria-labelledby="orbit-title">
        <svg className="vault-stars" viewBox="0 0 1000 520" fill="currentColor" aria-hidden="true">
          {Array.from({ length: 80 }, (_, i) => {
            const x = (i * 159) % 1000;
            if (x > 138 && x < 862) return null;
            return <circle key={i} cx={x} cy={24 + (i * 89) % 382} r={i % 4 === 0 ? 2.5 : 1.25} />;
          })}
          <path d="M155 75q1 15 15 16-14 2-15 16-1-14-15-16 14-1 15-16M904 215q2 13 14 14-12 1-14 14-2-13-14-14 12-1 14-14" />
        </svg>
        <div className="vault-orbit-copy">
          <h1 id="orbit-title">Back in orbit<span className="text-signal">.</span></h1>
          <p>Hey <strong>@{username}</strong>, you picked up Ping’s signal, pieced together eight memories and guided him home. Thanks for being curious. &nbsp; — Bikash</p>
          <div className="vault-orbit-actions">
            <a className="vault-read" href="#rewards"><ArrowDownRight aria-hidden="true" /> Open your rewards</a>
            <LetterButton className="vault-back" />
          </div>
        </div>
        <div className="vault-horizon" aria-hidden="true" />
      </section>

      <VaultLetter>
        <GoldenEnvelope />
        <article className="vault-letter" aria-label="A letter from Bikash">
          <time dateTime={completedAt}>{completionDate("long")}</time>
          <Postage date={date} />
          <p>Hey @{username},</p>
          <p>You explored my work, inspected my code, fixed my systems, travelled through time, and helped a little robot find his way home.</p>
          <p>I hope you had as much fun finding these clues as I did hiding them.</p>
          <p>Thanks for being curious.</p>
          <p>— Bikash</p>
        </article>
      </VaultLetter>

      <VaultRewards username={username} xp={xp} completedAt={completedAt} memories={memories} />
    </VaultSession>
  );
}

function GoldenEnvelope() {
  return (
    <div className="vault-envelope" aria-hidden="true">
      <svg className="vault-pocket" viewBox="0 0 600 360">
        <defs>
          <filter id="envelope-grain">
            <feTurbulence type="fractalNoise" baseFrequency=".64" numOctaves="3" seed="28" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <linearGradient id="envelope-emerald" x2=".4" y2="1">
            <stop stopColor="#357468" />
            <stop offset="1" stopColor="#1b5147" />
          </linearGradient>
          <g id="envelope-corner" fill="none" stroke="#ecd392" strokeWidth="1.15">
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} opacity=".8" d={`M${156 + i * 8} 346 Q${42 + i * 4} 333 37 320 Q14 ${308 - i * 4} 14 ${223 - i * 5}`} />
            ))}
            <path fill="#fad78a" d="M38 310q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10" />
          </g>
        </defs>
        <path d="M0 360 300 137 600 360" fill="url(#envelope-emerald)" stroke="#10392f" strokeWidth="2" />
        <use href="#envelope-corner" />
        <use href="#envelope-corner" transform="translate(600 0) scale(-1 1)" />
        <rect width="600" height="360" className="vault-grain" />
      </svg>
      <div className="vault-flap">
        <svg viewBox="0 0 600 216">
          <path id="envelope-lid" d="M0 0H600L312 209Q300 217 288 209Z" fill="url(#envelope-emerald)" />
          <path d="M22 0 300 201 578 0" fill="none" stroke="#ecd392" strokeWidth="1.5" opacity=".8" />
          <clipPath id="envelope-fold"><use href="#envelope-lid" /></clipPath>
          <g clipPath="url(#envelope-fold)"><rect width="600" height="216" className="vault-grain" /></g>
        </svg>
        <svg className="vault-seal" viewBox="-66 -66 132 132">
          <defs>
            <linearGradient id="envelope-gold" x2=".6" y2="1">
              {["#8d4a10", "#ffd582", "#fff0b2", "#b46b26", "#945111", "#d9a350", "#ffdf91", "#a45716"].map((color, i) => (
                <stop key={color} offset={i / 7} stopColor={color} />
              ))}
            </linearGradient>
            <path id="envelope-wax" d="M-3 -59C12 -62 24 -53 35 -48S57 -33 57 -19C58 -6 65 0 58 16S49 44 30 51C10 58 0 65 -16 59S-42 53 -49 38C-55 23 -66 9 -59 -10S-53 -39 -39 -47S-19 -54 -3 -59Z" />
          </defs>
          <use href="#envelope-wax" fill="#714016" y="4" />
          <use href="#envelope-wax" fill="url(#envelope-gold)" stroke="#ffdf91" />
          <circle r="50" fill="#7a4312" stroke="#ffd582" strokeWidth="2" />
          <circle r="47" fill="url(#envelope-gold)" stroke="#79410b" strokeWidth="1.5" />
          <circle r="42" stroke="#64320e" strokeWidth="3.5" strokeDasharray="1 5" strokeLinecap="round" fill="none" />
          <circle r="37" stroke="#ffe19a" fill="none" />
          <text textAnchor="middle" y="20" fill="#361800" stroke="#ffe9a5" strokeWidth=".7" fontFamily="Georgia, serif" fontSize="59" fontStyle="italic">B</text>
        </svg>
      </div>
    </div>
  );
}

function Postage({ date }: { date: string }) {
  return (
    <>
      <svg className="vault-stamp" viewBox="0 0 100 120" aria-hidden="true">
        <defs>
          <mask id="stamp-paper">
            <rect width="100" height="120" fill="white" stroke="black" strokeWidth="3.6" strokeLinecap="round" strokeDasharray=".1 4.9" />
          </mask>
          <pattern id="stamp-engraving" width="4" height="3" patternUnits="userSpaceOnUse">
            <path d="M0 1h4" stroke="#264f56" strokeWidth=".65" />
          </pattern>
        </defs>
        <rect width="100" height="120" fill="#f6eed9" mask="url(#stamp-paper)" />
        <rect x="6" y="6" width="88" height="108" fill="#173f49" />
        <rect x="8" y="8" width="84" height="86" fill="#f9e7bf" />
        <circle cx="32" cy="43" r="15" fill="#d96336" />
        <rect x="8" y="8" width="84" height="86" fill="url(#stamp-engraving)" opacity=".42" />
        <g fill="#173f49" fontWeight="700">
          <text x="13" y="25" fontSize="14" lang="ne">नेपाल</text>
          <text x="88" y="29" fontSize="25" fontFamily="Georgia, serif" textAnchor="end">5</text>
        </g>
        <path fill="#66888a" d="M8 55l9-8 12 13 14-7 25-8 9 6 7-9 8 8v40H8Z" />
        <path fill="#fff6da" d="M8 75l18-13 10-12 6-2 14-20 5 10 5-6 6 19 6 4 14 18v20H8Z" />
        <path fill="#285661" d="M8 79l18-17-4 9 17-15-6 12 12-10 11-30 5 10-5 13 10-19 6 19 6 4 14 18v20H8Z" />
        <path fill="#fff6da" d="M56 35l-4 18-15 20 16-15 5-11-1 10 8-17-3 18 11 14-15-11-10 10 7-13-10 11 6-13Z" />
        <path fill="#173f49" d="M8 76l14-3 14 5 10 1 17-9 16-4 13-8v37H8Z" />
        <path fill="none" stroke="#b4c3ae" strokeWidth=".8" d="M8 79l18-2 19 6 23-11 24-7M8 83l16-2 19 5 29-11 20-4M8 87l26-1 14 4 28-11 16-2M61 89l18-6 13-1" />
        <path stroke="#f6eed9" fill="none" d="M8 94h84M8 96h84M8 98v14h84V98" />
        <text x="50" y="109" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="bold" fontSize="10.5" letterSpacing="1" fill="#fff3d4">NEPAL POST</text>
      </svg>
      <svg className="vault-postmark" viewBox="0 0 148 70" fill="none" stroke="currentColor" aria-hidden="true">
        <circle cx="35" cy="35" r="32" strokeWidth="1.8" />
        <circle cx="35" cy="35" r="29.5" strokeDasharray="84 1 46 2" />
        <path id="pokhara-arc" stroke="none" d="M15 35a20 20 0 0 1 40 0" />
        <path id="nepal-arc" stroke="none" d="M10 35a25 25 0 0 0 50 0" />
        <path d="M7 28h56M7 42h56" />
        <g textAnchor="middle" fill="currentColor" stroke="none" fontFamily="Arial, sans-serif" fontWeight="700">
          <text fontSize="8" letterSpacing="1.2"><textPath href="#pokhara-arc" startOffset="50%">POKHARA</textPath></text>
          <text fontSize="8" letterSpacing="2"><textPath href="#nepal-arc" startOffset="50%">NEPAL</textPath></text>
          <text x="35" y="38" fontSize="8.2">{date.toUpperCase()}</text>
        </g>
        {[20, 27, 34, 41, 48].map(y => <path key={y} strokeWidth="1.5" d={`M68 ${y}q10-6 20 0t20 0t20 0t20 0`} />)}
      </svg>
    </>
  );
}
