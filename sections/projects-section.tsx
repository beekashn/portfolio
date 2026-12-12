import { brandIcons } from "@/components/brand-icons";
import { SectionReveal } from "@/components/section-reveal";
import { projects } from "@/lib/site-data";
import "./projects-section.css";

const projectModes = [
  {
    label: "API platform",
    icons: [brandIcons.nodejs, brandIcons.postgresql, brandIcons.redis],
    path: "Request path",
    steps: ["Request", "Auth & tracing", "Rate limits", "Redis cache", "PostgreSQL"],
  },
  {
    label: "Delivery pipeline",
    icons: [brandIcons.githubActions, brandIcons.docker, brandIcons.aws],
    path: "Release path",
    steps: ["GitHub Actions", "Docker & ECR", "EC2 & SSM", "Nginx & HTTPS"],
  },
  {
    label: "Payments system",
    icons: [brandIcons.stripe, brandIcons.firebase, brandIcons.sendgrid],
    path: "Payment path",
    steps: ["Stripe checkout", "Webhook", "Firestore", "SendGrid"],
  },
];

export function ProjectsSection() {
  const GitHubIcon = brandIcons.github;
  return (
    <SectionReveal>
      <section id="projects" className="projects-showcase scroll-mt-(--header-h) border-b border-border" aria-labelledby="projects-title">
        <div className="mx-auto w-full max-w-(--container) px-(--gutter)">
          <header className="projects-header" data-reveal>
            <div>
              <h2 id="projects-title">Selected projects.</h2>
              <p>A look at what happens behind the interface.</p>
            </div>
            <a className="projects-link" href="https://github.com/beekashn" target="_blank" rel="noreferrer"><GitHubIcon /> All on GitHub</a>
          </header>

          <ol className="project-list">
            {projects.map((project, index) => {
              const mode = projectModes[index];
              return (
                <li key={project.title} data-reveal>
                  <article className="project-row" aria-labelledby={`project-${index}`}>
                    <div className="project-row__index" aria-hidden="true">0{index + 1}</div>
                    <div className="project-row__summary">
                      <p className="project-row__type">{mode.label}</p>
                      <h3 id={`project-${index}`}>{project.title}</h3>
                      <p className="project-row__description">{project.description}</p>
                      <details className="project-details">
                        <summary>Project details</summary>
                        <p>{project.stack}</p>
                        <ul>{project.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>
                        {project.githubUrl && <a className="projects-link" href={project.githubUrl} target="_blank" rel="noreferrer"><GitHubIcon /> GitHub profile</a>}
                      </details>
                    </div>
                    <figure className="project-diagram">
                      <div className="project-diagram__header">
                        <figcaption>{mode.path}</figcaption>
                        <div className="project-diagram__marks" aria-hidden="true">{mode.icons.map((Icon, iconIndex) => <Icon key={iconIndex} />)}</div>
                      </div>
                      <ol>{mode.steps.map((step) => <li key={step}><span>{step}</span></li>)}</ol>
                    </figure>
                  </article>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </SectionReveal>
  );
}
