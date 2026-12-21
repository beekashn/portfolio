"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { motion, MotionConfig, useInView } from "motion/react";
import { brandIcons } from "@/components/brand-icons";
import { projects } from "@/lib/projects";
import { githubUrl } from "@/lib/site-data";
import { ProjectIllustration } from "./project-illustration";
import "./projects-section.css";

const count = projects.length;

function wrap(turn: number) {
  return (turn % count + count) % count;
}

// Keep one extra model beyond each preview so it can rotate in during a drag.
function orbitSteps(active: number) {
  if (count === 1) return [0];
  if (count === 2) return active === 0 ? [0, 1] : [-1, 0];
  return count === 3 ? [-1, 0, 1] : [-2, -1, 0, 1, 2];
}

export function ProjectsSection() {
  const [turn, setTurn] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const section = useRef<HTMLElement>(null);
  const drag = useRef({ id: -1, startX: 0, startY: 0, offset: 0 });
  const visible = useInView(section);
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
  }

  function changeProject(direction: number) {
    const step = count === 2 ? 1 - 2 * active : direction;
    const follow = section.current?.querySelector(".project-model:focus");
    setTurn(current => current + step);
    if (follow) requestAnimationFrame(focusCurrent);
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
      data-visible={visible} data-expanded={expanded} data-no-click-spark onKeyDown={navigate}>
      <MotionConfig reducedMotion="user" transition={{ duration: .65, ease: [.22, 1, .36, 1] }}>
        <div className="projects-layout mx-auto w-full max-w-(--container) px-(--gutter)">
          <header>
            <h2 id="projects-title"><span className="text-signal">04</span> / Selected projects</h2>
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
            <div className="project-light" />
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
