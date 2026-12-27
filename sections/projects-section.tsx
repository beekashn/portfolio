"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { inView } from "motion";
import { motion, MotionConfig } from "motion/react";
import { brandIcons } from "@/components/brand-icons";
import { HuntTrace } from "@/components/hunt-trace";
import { projects } from "@/lib/projects";
import { notifyPing, pingPreference } from "@/lib/ping";
import { githubUrl, sectionNumber } from "@/lib/site-data";
import { ProjectIllustration } from "./project-illustration";
import "./projects-section.css";

const count = projects.length;

const projectTips = {
  properties: ["How does a search get faster?", "Redis saves a second database trip."],
  portfolio: ["This one is the site you're on!", "Try Focus Mode for a printable view."],
  pipeline: ["From a Git push to EC2!", "Docker packs it. ECR stores it."],
  payments: ["Follow a tenant’s payment.", "Stripe pings. SendGrid emails."],
};

function makeTurnSound(context: AudioContext) {
  const { sampleRate } = context;
  const buffer = context.createBuffer(1, Math.ceil(sampleRate * .22), sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate;
    const ring = .022 * Math.sin(2 * Math.PI * 1046.5 * t) * Math.exp(-32 * t);
    const shimmer = .007 * Math.sin(2 * Math.PI * 2780 * t) * Math.exp(-75 * t);
    samples[i] = (ring + shimmer) * (1 - Math.exp(-2400 * t));
  }
  return buffer;
}

function makeRevealSound(context: AudioContext) {
  const { sampleRate } = context;
  const buffer = context.createBuffer(1, Math.ceil(sampleRate * .5), sampleRate);
  const samples = buffer.getChannelData(0);
  for (const [frequency, delay] of [[523.25, 0], [784, .085]]) {
    const start = Math.round(delay * sampleRate);
    for (let i = start; i < samples.length; i++) {
      const t = (i - start) / sampleRate;
      const envelope = (1 - Math.exp(-100 * t)) * Math.exp(-14 * t);
      samples[i] += .025 * envelope * Math.sin(2 * Math.PI * frequency * t);
    }
  }
  return buffer;
}

function wrap(turn: number) {
  return (turn % count + count) % count;
}

// Keep one extra model beyond each preview so it can rotate in during a drag.
function orbitSteps(active: number) {
  if (count === 1) return [0];
  if (count === 2) return active === 0 ? [0, 1] : [-1, 0];
  // Keep all three buttons in DOM order so moving a node can't interrupt its orbit.
  if (count === 3) return [-1, 0, 1].map(slot => wrap(slot - active + 1) - 1);
  return [-2, -1, 0, 1, 2];
}

export function ProjectsSection() {
  const [turn, setTurn] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const section = useRef<HTMLElement>(null);
  const drag = useRef({ id: -1, startX: 0, startY: 0, offset: 0 });
  const audio = useRef<{ context: AudioContext; turn: AudioBuffer; reveal?: AudioBuffer; source?: AudioBufferSourceNode } | null>(null);
  // Only the CSS animations need visibility changes, not the illustration tree.
  useEffect(() => {
    const root = section.current;
    if (!root) return;
    return inView(root, () => {
      root.dataset.visible = "true";
      return () => { delete root.dataset.visible; };
    });
  }, []);

  useEffect(() => () => {
    void audio.current?.context.close();
    audio.current = null;
  }, []);

  if (!count) return null;

  const active = wrap(turn);
  const project = projects[active];
  const tools = expanded ? project.stack : project.stack.filter(tool => tool.icon).slice(0, 3);
  const GitHub = brandIcons.github;

  function focusCurrent() {
    section.current?.querySelector<HTMLButtonElement>('.project-model[aria-current="true"]')?.focus({ preventScroll: true });
  }

  function toggleDetails() {
    focusCurrent();
    setExpanded(!expanded);
    notifyPing("projects", expanded ? "Back in orbit. Pick another!" : projectTips[project.illustration][1]);
    if (!expanded) playSound("reveal");
  }

  function changeProject(direction: number) {
    const step = count === 2 ? 1 - 2 * active : direction;
    const follow = section.current?.querySelector(".project-model:focus");
    setTurn(current => current + step);
    const next = projects[wrap(turn + step)];
    notifyPing("projects", projectTips[next.illustration][expanded ? 1 : 0]);
    if (follow) requestAnimationFrame(focusCurrent);
    playSound("turn");
  }

  function playSound(sound: "turn" | "reveal") {
    if (pingPreference("muted")) return;
    try {
      if (!audio.current) {
        const context = new AudioContext();
        audio.current = { context, turn: makeTurnSound(context) };
      }
      const { context, turn, source } = audio.current;
      if (context.state !== "running") void context.resume().catch(() => {});
      source?.stop();
      const next = context.createBufferSource();
      next.buffer = sound === "turn" ? turn : (audio.current.reveal ??= makeRevealSound(context));
      next.connect(context.destination);
      const rotating = sound === "turn" && matchMedia("(prefers-reduced-motion: no-preference)").matches;
      next.start(context.currentTime + (rotating ? .54 : 0));
      audio.current.source = next;
    } catch {
      // Project navigation also works when the browser blocks audio.
    }
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current.id !== event.pointerId) return;
    event.currentTarget.style.removeProperty("--drag");
    const { offset } = drag.current;
    if (event.type === "pointerup" && Math.abs(offset) > .24) {
      changeProject(-Math.sign(offset));
    }
    drag.current.id = -1;
  }

  function navigate(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && expanded) return toggleDetails();
    if (count < 2 || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    changeProject(event.key === "ArrowLeft" ? -1 : 1);
  }

  return (
    <section id="projects" ref={section} className="bg-secondary" aria-labelledby="projects-title"
      style={{ "--project-light": project.color } as CSSProperties}
      data-expanded={expanded} data-no-click-spark onKeyDown={navigate}>
      <MotionConfig reducedMotion="user" transition={{ duration: .65, ease: [.22, 1, .36, 1] }}>
        <div className="projects-layout mx-auto w-full max-w-(--container) px-(--gutter)">
          <header>
            <h2 id="projects-title"><span className="text-signal">{sectionNumber("projects")}</span> / Selected projects</h2>
            {expanded ? (
              <button type="button" className="project-close" aria-label="Close project details" onClick={toggleDetails}>
                <X aria-hidden="true" />
              </button>
            ) : (
              <a href={githubUrl} target="_blank" rel="noreferrer">
                <GitHub /> GitHub <ArrowUpRight aria-hidden="true" />
              </a>
            )}
          </header>

          <motion.div layout layoutDependency={expanded} className="project-stage" role="group" aria-label={count > 1 ? "Choose a project" : "Project"}
            data-count={count} style={{ "--turn": turn } as CSSProperties}
            onPointerDown={event => {
              if (count < 2 || !event.isPrimary || event.button !== 0) return;
              drag.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, offset: 0 };
            }}
            onPointerMove={event => {
              if (event.pointerId !== drag.current.id || !event.buttons) return;
              const stage = event.currentTarget;
              const dx = event.clientX - drag.current.startX;
              if (!stage.style.getPropertyValue("--drag")) {
                if (Math.abs(dx) < 6 || Math.abs(dx) <= Math.abs(event.clientY - drag.current.startY)) return;
                stage.setPointerCapture(event.pointerId);
              }
              const offset = dx / (stage.clientWidth * .4);
              drag.current.offset = count === 2
                ? Math.max(active - 1, Math.min(active, offset))
                : Math.max(-1, Math.min(1, offset));
              stage.style.setProperty("--drag", String(drag.current.offset));
            }}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
          >
            <div key={`light-${project.id}`} className="project-light" />
            {orbitSteps(active).map(step => {
              const slot = turn + step;
              const { id, title, color, illustration } = projects[wrap(slot)];
              const current = step === 0;
              const buffer = Math.abs(step) > 1;
              return (
                <motion.button layout layoutDependency={expanded} className="project-model" type="button" key={count > 3 ? slot : id}
                  style={{ "--slot": slot, "--accent": color } as CSSProperties}
                  data-step={step} inert={buffer || (expanded && !current)} aria-current={current}
                  aria-label={current ? `${expanded ? "Hide" : "Show"} details for ${title}` : title}
                  aria-expanded={current ? expanded : undefined}
                  aria-controls={current ? "project-info" : undefined}
                  onClick={() => current ? toggleDetails() : changeProject(step)}>
                  <ProjectIllustration name={illustration} />
                  {!current && !buffer && (
                    <span aria-hidden="true">
                      {step < 0 && <ArrowLeft />}
                      <span>{title}</span>
                      {step > 0 && <ArrowRight />}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </motion.div>

          <div className="project-copy" id="project-info" aria-live="polite" aria-atomic="true">
            <div key={project.id} className="project-intro">
              <motion.h3 layout="position">{project.title}</motion.h3>
              {expanded && <HuntTrace stop={project.id} />}
              {!expanded && <p>{project.description}</p>}
              {tools.length > 0 && (
                <ul className="project-tools">
                  {tools.map(({ name, shortName, icon }) => {
                    const Icon = icon && brandIcons[icon];
                    return <motion.li layout="position" key={name}>{Icon && <Icon />}{expanded ? name : shortName ?? name}</motion.li>;
                  })}
                </ul>
              )}
              {expanded && (
                <ol className="project-details">
                  {project.highlights.map(({ title, description }, index) => (
                    <li key={title} style={{ "--index": index } as CSSProperties}>
                      <h4>{title}</h4>
                      <p>{description}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
          {expanded && count > 1 && (
            <div className="project-controls">
              <button type="button" onClick={() => changeProject(-1)}><ArrowLeft aria-hidden="true" /> Previous</button>
              <span>{String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
              <button type="button" onClick={() => changeProject(1)}>Next <ArrowRight aria-hidden="true" /></button>
            </div>
          )}
        </div>
      </MotionConfig>
    </section>
  );
}
