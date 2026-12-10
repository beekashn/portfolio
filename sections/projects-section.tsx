import { brandIcons } from "@/components/brand-icons";
import { SectionHeading } from "@/components/section-heading";
import { SectionReveal } from "@/components/section-reveal";
import { projects } from "@/lib/site-data";

const GitHubIcon = brandIcons.github;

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
      <section id="projects" className="scroll-mt-(--header-h) pt-(--section-gap)" aria-labelledby="projects-title">
        <div className="mx-auto w-full max-w-(--container) px-(--gutter)">
          <SectionHeading
            id="projects-title"
            title="Selected projects."
            description="A compact look at three projects that reflect how I approach system design, delivery, and dependable software."
            aside={
              <a href="https://github.com/beekashn" target="_blank" rel="noreferrer" className="inline-flex min-h-11 cursor-pointer items-center gap-2 border-0 bg-transparent p-0 font-(family-name:--font-display) text-base leading-[1.2] font-medium text-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:decoration-signal active:text-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4 [&_svg]:shrink-0">
                <GitHubIcon />
                All on GitHub
              </a>
            }
          />

          <ol className="list-none border-t border-foreground">
            {projects.map((project, index) => {
              const mode = projectModes[index];
              const Icon = mode.icon;

              return (
                <li key={project.title} data-reveal>
                  <article className="grid grid-cols-12 gap-x-(--gap-columns) gap-y-10 border-b border-border-strong py-16" aria-labelledby={`project-${index}`}>
                    <div className="col-span-full grid content-start gap-4 min-[60.001rem]:col-span-5 [&_ul]:mt-2">
                      <h3 id={`project-${index}`} className="text-(length:--text-project) leading-[1.05] font-semibold tracking-[-.03em]">
                        {project.title}
                      </h3>
                      <p className="inline-flex items-center gap-2 font-(family-name:--font-display) text-sm leading-[1.2] font-medium text-system [&_svg]:size-4 [&_svg]:shrink-0">
                        <Icon />
                        {mode.label}
                      </p>
                      <p className="max-w-[46ch] text-subtle">{project.description}</p>
                      <ul className="flex list-none flex-wrap gap-2" aria-label="Stack">
                        {project.stack.split(", ").map((tech) => (
                          <li key={tech} className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded border border-border bg-background px-2.5 font-(family-name:--font-display) text-sm leading-none font-medium text-subtle [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
                            {tech}
                          </li>
                        ))}
                      </ul>
                      {project.githubUrl && (
                        <a href={project.githubUrl} target="_blank" rel="noreferrer" className="mt-2 justify-self-start inline-flex min-h-11 cursor-pointer items-center gap-2 border-0 bg-transparent p-0 font-(family-name:--font-display) text-base leading-[1.2] font-medium text-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:decoration-signal active:text-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4 [&_svg]:shrink-0">
                          <GitHubIcon />
                          View on GitHub
                        </a>
                      )}
                    </div>

                    <div className="col-span-full grid content-start gap-10 min-[60.001rem]:col-span-6 min-[60.001rem]:col-start-7">
                      <figure className="on-panel bg-card text-card-foreground supports-[corner-shape:bevel]:rounded-[16px_4px] supports-[corner-shape:bevel]:[corner-shape:bevel_round_bevel_round] m-0 rounded-lg p-6 [&_figcaption]:font-(family-name:--font-display) [&_figcaption]:text-sm [&_figcaption]:font-medium [&_figcaption]:text-muted-foreground [&_ol]:mt-4 [&_ol]:flex [&_ol]:list-none [&_ol]:flex-wrap [&_ol]:items-center [&_ol]:gap-y-3 [&_li]:relative [&_li]:inline-flex [&_li]:min-h-9 [&_li]:items-center [&_li]:rounded [&_li]:border [&_li]:border-border-strong [&_li]:bg-secondary [&_li]:px-3 [&_li]:font-(family-name:--font-display) [&_li]:text-sm [&_li]:font-medium [&_li:first-child]:border-system [&_li:not(:last-child)]:mr-6 [&_li:not(:last-child)]:after:absolute [&_li:not(:last-child)]:after:top-1/2 [&_li:not(:last-child)]:after:left-full [&_li:not(:last-child)]:after:h-px [&_li:not(:last-child)]:after:w-6 [&_li:not(:last-child)]:after:bg-system [&_li:not(:last-child)]:after:content-['']">
                        <figcaption>{mode.path}</figcaption>
                        <ol>
                          {mode.steps.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                      </figure>

                      <div className="[&_h4]:font-(family-name:--font-display) [&_h4]:font-semibold [&_ul]:mt-3 [&_ul]:list-none [&_li]:grid [&_li]:grid-cols-[24px_minmax(0,1fr)] [&_li]:border-t [&_li]:border-border [&_li]:py-4 [&_li]:text-subtle [&_li]:before:mt-[.8em] [&_li]:before:h-px [&_li]:before:w-2.5 [&_li]:before:bg-system [&_li]:before:content-['']">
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
