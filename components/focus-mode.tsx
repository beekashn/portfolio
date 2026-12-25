"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, FileText, Mail, MapPin, Plus } from "lucide-react";
import { contactEmail, cvLink, education, experience, githubUrl, linkedinUrl, profile, stats } from "@/lib/site-data";
import { projects } from "@/lib/projects";
import { tools } from "@/lib/skills";
import { brandIcons } from "./brand-icons";
import { SoftSkillsAndLanguages } from "./soft-skills-and-languages";
import { ThemeToggle } from "./theme-toggle";

const groups = ["Backend", "Data & caching", "DevOps", "Frontend"];

export function FocusMode({ onExit }: { onExit: () => void }) {
  function returnToPortfolio(event: { preventDefault(): void }) {
    event.preventDefault();
    onExit();
  }

  return (
    <article className="focus-resume mx-auto w-full max-w-(--container) px-(--gutter)" id="focus-home" aria-label="Bikash Basaula résumé" data-no-click-spark>
      <div className="focus-columns">
        <div className="focus-personal">
          <section className="focus-profile" id="focus-about">
            <div className="focus-identity">
              <div className="focus-photo">
                <Image src="/images/portraits/bikash-hero.webp" width={300} height={300} alt="" loading="eager" />
              </div>
              <div>
                <h1>
                  <Link href="/" title="Back to portfolio" onNavigate={returnToPortfolio}>
                    {profile.name}<span>.</span>
                  </Link>
                </h1>
                <p className="focus-role">{profile.role}</p>
                <ul className="focus-stats">
                  <li><strong>{stats[0].value}+</strong> products</li>
                  <li><strong>{stats[1].value}+</strong> years</li>
                </ul>
              </div>
            </div>
            <p className="focus-bio">
              {profile.bio} I’ve shipped {stats[0].value}+ products in {stats[1].value}+ years.
            </p>
            <p className="focus-meta"><MapPin size={16} aria-hidden="true" />{profile.location}</p>
          </section>
          <section id="focus-contact">
            <h2>Contact</h2>
            <dl className="focus-details">
              <div>
                <dt><Mail size={16} aria-hidden="true" />Email</dt>
                <dd><a href={`mailto:${contactEmail}`}>{contactEmail}</a></dd>
              </div>
              <div>
                <dt><brandIcons.linkedin style={{ color: "currentColor" }} />LinkedIn</dt>
                <dd><a href={linkedinUrl}>{profile.name}</a></dd>
              </div>
              <div>
                <dt><brandIcons.github />GitHub</dt>
                <dd><a href={githubUrl}>{githubUrl.split("/").pop()}</a></dd>
              </div>
              <div>
                <dt><FileText size={16} aria-hidden="true" />Résumé</dt>
                <dd><a {...cvLink}>Download CV (PDF)</a></dd>
              </div>
            </dl>
            <div className="focus-return">
              <Link href="/" onNavigate={returnToPortfolio}>
                <ArrowLeft size={16} aria-hidden="true" /> Back to portfolio
              </Link>
              <ThemeToggle />
            </div>
          </section>
          <p className="focus-print-contact">{contactEmail} · {linkedinUrl} · {githubUrl}</p>
        </div>
        <div className="focus-work">
          <section id="focus-journey">
            <h2>Experience</h2>
            {experience.map(job => (
              <div className="focus-job" key={job.period}>
                <div><h3>{job.title}</h3><span>{job.period}</span></div>
                <p className="focus-employer">{job.meta}</p>
                <p>{job.summary}</p>
              </div>
            ))}
          </section>
          {projects.length > 0 && (
            <section id="focus-projects">
              <h2>Selected projects</h2>
              {projects.map(project => (
                <details key={project.id} className="focus-project">
                  <summary>
                    <span className="focus-project-name">{project.title}<Plus size={16} /></span>
                    <span>{project.description}</span>
                    <span className="focus-stack">
                      {project.stack.map(item => <span key={item.name}>{item.name}</span>)}
                    </span>
                  </summary>
                  <ul>{project.highlights.map(point => <li key={point.title}><strong>{point.title}.</strong> {point.description}</li>)}</ul>
                </details>
              ))}
            </section>
          )}
          <section>
            <h2>Education</h2>
            {education.map(entry => (
              <div className="focus-education" key={entry.milestone}>
                <h3>{entry.title}</h3>
                <p>{entry.meta}</p>
                <p>{entry.period} · {entry.grade}</p>
              </div>
            ))}
          </section>
        </div>
        <div id="focus-skills">
          <section>
            <h2>Technical skills</h2>
            {groups.map(group => (
              <div className="focus-group" key={group}>
                <h3>{group}</h3>
                <div className="focus-stack">
                  {tools.filter(tool => tool[3] === group).map(([name]) => (
                    <span key={name}>{name}</span>
                  ))}
                </div>
              </div>
            ))}
          </section>
          <SoftSkillsAndLanguages asSections />
        </div>
      </div>
    </article>
  );
}
