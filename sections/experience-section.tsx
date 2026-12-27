"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Download, Minus, Plus } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import CountUp from "@/components/CountUp";
import { HuntTrace } from "@/components/hunt-trace";
import { SectionReveal } from "@/components/section-reveal";
import { cvLink, education, experience, sectionNumber } from "@/lib/site-data";
import { notifyPing, pingPreference } from "@/lib/ping";
import { JourneyParticles } from "./journey-particles";
import "./experience-section.css";

const stops = [...experience, ...education].reverse();
const milestoneTips = {
  School: "Rewind to Pokhara, 2017!",
  "Higher Secondary": "Next up, two years of science.",
  Engineering: "From circuits to distributed systems!",
  Internship: "Bug hunting at DataInsight!",
  "Software Engineer": "From intern to engineer at DataInsight!",
};

function Period({ period }: { period: string }) {
  const dates = period.split(" - ");
  return (
    <span className="journey-year" aria-hidden="true">
      {dates.map((date, index) => date === "Present"
        ? <span key={date}>Present</span>
        : <CountUp key={date} prefix={date.slice(0, -4)}
            from={index && dates[0].length === 4 ? Number(dates[0]) : 2010}
            to={Number(date.slice(-4))} duration={.85} />)}
    </span>
  );
}

export function ExperienceSection() {
  const [active, setActive] = useState(stops.length - 1);
  const [expanded, setExpanded] = useState(false);
  const swipe = useRef({ x: 0, y: 0 });
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => () => {
    void audio.current?.close();
    audio.current = null;
  }, []);

  const reduced = useReducedMotion();
  const item = stops[active];
  if (!item) return null;
  const category = active < education.length ? "Education" : "Experience";

  function select(index: number) {
    if (index === active) return;
    setExpanded(false);
    setActive(index);
    notifyPing("journey", milestoneTips[stops[index].milestone]);

    if (pingPreference("muted")) return;
    try {
      const context = audio.current ??= new AudioContext();
      if (context.state !== "running") void context.resume().catch(() => {});
      const note = context.createOscillator();
      const volume = context.createGain();
      const now = context.currentTime;
      // Each milestone moves up one whole tone along the timeline.
      note.frequency.value = 392 * 2 ** (index / 6);
      volume.gain.setValueAtTime(0, now);
      volume.gain.linearRampToValueAtTime(.035, now + .012);
      volume.gain.exponentialRampToValueAtTime(.0001, now + .32);
      note.connect(volume).connect(context.destination);
      note.start(now);
      note.stop(now + .33);
    } catch {
      // Milestones still work when the browser blocks audio.
    }
  }

  function move(step: number) {
    select((active + step + stops.length) % stops.length);
  }

  function navigate(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") return setExpanded(false);
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(".journey-stop"));
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    const next = ((index < 0 ? active : index) + step + stops.length) % stops.length;
    select(next);
    buttons[next].focus({ preventScroll: true });
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    const target = event.target as Element;
    if (!event.isPrimary || event.button !== 0 || target.closest("button")) return;
    if (event.pointerType === "mouse" && !target.closest(".journey-particles")) return;
    swipe.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const dx = event.clientX - swipe.current.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(event.clientY - swipe.current.y)) move(-Math.sign(dx));
  }

  return (
    <SectionReveal>
      <section id="journey" aria-labelledby="journey-title" data-no-click-spark data-education={category === "Education"}
        onKeyDown={navigate}>
        <div className="journey-layout mx-auto w-full max-w-(--container) px-(--gutter)" data-reveal>
          <header>
            <h2 id="journey-title"><span className="text-signal">{sectionNumber("journey")}</span> / Journey</h2>
            <a {...cvLink}>
              <Download size={17} aria-hidden="true" /> Download CV
            </a>
          </header>

          <div className="journey-stage" onPointerDown={startSwipe} onPointerUp={finishSwipe}>
            <JourneyParticles milestone={item.milestone} />
            <div className="journey-story" aria-live="polite" aria-atomic="true">
              <article key={item.milestone}>
                <div className="journey-heading">
                  <p className="journey-period">
                    <span className="sr-only">{category}, {item.period}</span>
                    <Period period={item.period} />
                  </p>
                  <h3 data-length={item.title.length > 40 ? "long" : item.title.length > 20 ? "medium" : "short"}>{item.title}</h3>
                  <p className="journey-place">{item.meta.replace(" | ", " · ")}</p>
                  <HuntTrace stop={item.milestone} />
                </div>
                <div className="journey-copy">
                  <p>{item.summary}</p>
                  {item.bullets.length > 0 && (
                    <>
                      <button type="button" aria-expanded={expanded} aria-controls="journey-highlights"
                        onClick={() => setExpanded(!expanded)}>
                        {expanded ? <Minus aria-hidden="true" /> : <Plus aria-hidden="true" />}
                        Highlights
                      </button>
                      <motion.div id="journey-highlights" initial={false} inert={!expanded}
                        animate={{ height: expanded ? "auto" : 0, opacity: expanded ? 1 : 0 }}
                        transition={{ duration: reduced ? 0 : .35, ease: [.22, 1, .36, 1] }}>
                        <ul>{item.bullets.map(bullet => <li key={bullet}>{bullet}</li>)}</ul>
                      </motion.div>
                    </>
                  )}
                </div>
              </article>
            </div>
            <div className="journey-timeline" role="group" aria-label="Education and experience milestones">
              <span className="journey-rail" aria-hidden="true"
                style={{ "--position": `${100 * active / (stops.length - 1)}%` } as CSSProperties} />
              {stops.map(({ milestone, period }, index) => (
                <button type="button" key={milestone} className="journey-stop"
                  aria-label={`${milestone}, ${period}`} aria-current={active === index}
                  onClick={() => select(index)}>
                  <span className="journey-dates">{period.replace(" - ", " – ")}</span>
                  <span className="journey-label">{milestone}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </SectionReveal>
  );
}
