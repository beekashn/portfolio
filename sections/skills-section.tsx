import { brandIcons } from "@/components/brand-icons";
import { SectionReveal } from "@/components/section-reveal";
import "./skills-section.css";

const toolGroups = [
  {
    name: "Build",
    tools: [
      ["Node.js", brandIcons.nodejs], ["TypeScript", brandIcons.typescript],
      ["JavaScript", brandIcons.javascript], ["Express", brandIcons.express],
      ["React", brandIcons.react], ["Next.js", brandIcons.nextjs],
      ["Tailwind CSS", brandIcons.tailwindcss], ["Vite", brandIcons.vite],
    ],
  },
  {
    name: "Data & integrations",
    tools: [
      ["PostgreSQL", brandIcons.postgresql], ["Redis", brandIcons.redis],
      ["MongoDB", brandIcons.mongodb], ["MySQL", brandIcons.mysql],
      ["Firebase", brandIcons.firebase], ["Stripe", brandIcons.stripe],
      ["SendGrid", brandIcons.sendgrid], ["JWT", brandIcons.jwt],
    ],
  },
  {
    name: "Ship & observe",
    tools: [
      ["Docker", brandIcons.docker], ["AWS", brandIcons.aws],
      ["Git", brandIcons.git], ["GitHub", brandIcons.github],
      ["GitHub Actions", brandIcons.githubActions], ["Nginx", brandIcons.nginx],
      ["Prometheus", brandIcons.prometheus], ["Grafana", brandIcons.grafana],
      ["Postman", brandIcons.postman],
    ],
  },
] as const;

export function SkillsSection() {
  return (
    <SectionReveal>
      <section id="skills" className="skills-showcase scroll-mt-(--header-h) border-b border-border bg-secondary" aria-labelledby="skills-title">
        <div className="skills-showcase__inner mx-auto w-full max-w-(--container) px-(--gutter)">
          <header className="skills-showcase__header" data-reveal>
            <h2 id="skills-title">Tools I trust in production.</h2>
            <p>From building APIs to shipping and keeping them reliable.</p>
          </header>

          <div className="skills-showcase__groups">
            {toolGroups.map((group) => (
              <div className="skills-group" key={group.name}>
                <h3>{group.name}</h3>
                <ul className="skills-group__tools">
                  {group.tools.map(([name, Icon], index) => (
                    <li className={index < 2 ? "skills-tool skills-tool--featured" : "skills-tool"} key={name} data-reveal>
                      <span className="skills-tool__content">
                        <Icon className="skills-tool__icon" />
                        <span>{name}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </SectionReveal>
  );
}
