import { brandIcons } from "@/components/brand-icons";
import { SectionHeading } from "@/components/section-heading";
import { SectionReveal } from "@/components/section-reveal";
import { projects } from "@/lib/site-data";

const GitHubIcon = brandIcons.github;

/**
 * How each project fits together, read left to right. Every step is taken
 * from that project's own stack and highlights in lib/site-data.ts.
 */
const projectModes = [
  {
    label: "API Platform",
    icon: brandIcons.postgresql,
    path: "Request path",
    steps: ["Request", "JWT, headers, tracing", "Rate limits", "Redis cache", "PostgreSQL"],
  },
  {
    label: "CI/CD Pipeline",
    icon: brandIcons.aws,
    path: "Release path",
    steps: ["GitHub Actions", "Docker image to ECR", "EC2 with SSM config", "Nginx with HTTPS"],
  },
  {
    label: "Payments System",
    icon: brandIcons.stripe,
    path: "Payment path",
    steps: ["Stripe checkout", "Webhook", "Firestore state", "SendGrid email"],
  },
];

export function ProjectsSection() {
  return (
    <SectionReveal>
      <section id="projects" className="section" aria-labelledby="projects-title">
        <div className="container">
          <SectionHeading
            id="projects-title"
            title="Selected projects."
            description="A compact look at three projects that reflect how I approach system design, delivery, and dependable software."
            aside={
              <a href="https://github.com/beekashn" target="_blank" rel="noreferrer" className="tlink">
                <GitHubIcon />
                All on GitHub
              </a>
            }
          />

          <ol className="projects">
            {projects.map((project, index) => {
              const mode = projectModes[index];
              const Icon = mode.icon;

              return (
                <li key={project.title} data-reveal>
                  <article className="project" aria-labelledby={`project-${index}`}>
                    <div className="project__intro">
                      <h3 id={`project-${index}`} className="project__title">
                        {project.title}
                      </h3>
                      <p className="project__kind">
                        <Icon />
                        {mode.label}
                      </p>
                      <p className="project__desc">{project.description}</p>
                      <ul className="chips" aria-label="Stack">
                        {project.stack.split(", ").map((tech) => (
                          <li key={tech} className="chip">
                            {tech}
                          </li>
                        ))}
                      </ul>
                      {project.githubUrl && (
                        <a href={project.githubUrl} target="_blank" rel="noreferrer" className="tlink">
                          <GitHubIcon />
                          View on GitHub
                        </a>
                      )}
                    </div>

                    <div className="project__detail">
                      <figure className="flow on-panel cut">
                        <figcaption>{mode.path}</figcaption>
                        <ol>
                          {mode.steps.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                      </figure>

                      <div className="built">
                        <h4>What I built</h4>
                        <ul>
                          {project.highlights.map((highlight) => (
                            <li key={highlight}>{highlight}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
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
