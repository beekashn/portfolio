import type { ComponentType, SVGProps } from "react";
import type { LucideIcon } from "lucide-react";
import { Activity, Database, GitBranch, Globe, ShieldCheck, Zap } from "lucide-react";
import { brandIcons } from "@/components/brand-icons";
import { SectionHeading } from "@/components/section-heading";
import { SectionReveal } from "@/components/section-reveal";

type IconProps = SVGProps<SVGSVGElement>;

/** What I care about most (formerly beside the hero portrait). */
const focusAreas = [
  { label: "System Design", value: "Services, queues, scaling, resilience" },
  { label: "Release Flow", value: "Containers, cloud, routing, delivery" },
  { label: "Stability", value: "Observability, caching, and safer rollouts" },
];

/** The backend foundation: six practice areas. */
const coreAreas: { label: string; sub: string; icon: LucideIcon }[] = [
  { label: "API Design", sub: "REST, contracts & middleware", icon: Globe },
  { label: "Auth & RBAC", sub: "JWT, roles & access control", icon: ShieldCheck },
  { label: "Caching", sub: "Redis, TTL & invalidation", icon: Zap },
  { label: "Data Modeling", sub: "Schema, relations & queries", icon: Database },
  { label: "CI / CD", sub: "Build, test & deploy pipelines", icon: GitBranch },
  { label: "Observability", sub: "Metrics, logs & tracing", icon: Activity },
];

const platformLane = [
  "Node.js",
  "TypeScript",
  "PostgreSQL",
  "Redis",
  "React",
  "Next.js",
  "JavaScript",
  "Express",
  "MongoDB",
  "MySQL",
] as const;

const deliveryLane = [
  "Docker",
  "AWS",
  "GitHub Actions",
  "Nginx",
  "Prometheus",
  "Grafana",
  "Postman",
  "Stripe",
  "SendGrid",
  "JWT",
  "Firebase",
  "Tailwind CSS",
  "Vite",
] as const;

const techIcons: Record<string, ComponentType<IconProps>> = {
  AWS: brandIcons.aws,
  React: brandIcons.react,
  "Next.js": brandIcons.nextjs,
  "Node.js": brandIcons.nodejs,
  Express: brandIcons.express,
  TypeScript: brandIcons.typescript,
  JavaScript: brandIcons.javascript,
  "Tailwind CSS": brandIcons.tailwindcss,
  Vite: brandIcons.vite,
  PostgreSQL: brandIcons.postgresql,
  Redis: brandIcons.redis,
  Firebase: brandIcons.firebase,
  MySQL: brandIcons.mysql,
  MongoDB: brandIcons.mongodb,
  Docker: brandIcons.docker,
  Nginx: brandIcons.nginx,
  "GitHub Actions": brandIcons.githubActions,
  JWT: brandIcons.jwt,
  Grafana: brandIcons.grafana,
  Postman: brandIcons.postman,
  Prometheus: brandIcons.prometheus,
  Stripe: brandIcons.stripe,
  SendGrid: brandIcons.sendgrid,
};

function ToolChips({ items }: { items: readonly string[] }) {
  return (
    <ul className="chips">
      {items.map((item) => {
        const Icon = techIcons[item] ?? brandIcons.nodejs;
        return (
          <li key={item} className="chip">
            <Icon />
            {item}
          </li>
        );
      })}
    </ul>
  );
}

export function SkillsSection() {
  return (
    <SectionReveal>
      <section id="skills" className="section section--band" aria-labelledby="skills-title">
        <div className="container">
          <SectionHeading
            id="skills-title"
            title="Tools I trust in production."
            description="The stack at the center of my backend work, with the surrounding tools organized by how they help me build, deliver, and keep systems understandable."
            aside={
              <div className="focus">
                <h3>What I care about most</h3>
                <ol>
                  {focusAreas.map((area) => (
                    <li key={area.label}>
                      <div>
                        <strong>{area.label}</strong>
                        <span>{area.value}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            }
          />

          <div data-reveal>
            <div className="practice__head">
              <h3>Backend foundation</h3>
            </div>
            <ul className="practice">
              {coreAreas.map((area) => {
                const Icon = area.icon;
                return (
                  <li key={area.label}>
                    <h4>
                      <Icon aria-hidden="true" />
                      {area.label}
                    </h4>
                    <p>{area.sub}</p>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="tools" data-reveal>
            <div className="tools__row">
              <h3>Frameworks and platform tools</h3>
              <ToolChips items={platformLane} />
              <p>Node.js, TypeScript, PostgreSQL, and Redis lead my work.</p>
            </div>
            <div className="tools__row">
              <h3>Shipping, visibility, and safeguards</h3>
              <ToolChips items={deliveryLane} />
              <p>Docker, AWS, Nginx, and Actions keep releases smooth.</p>
            </div>
            <p className="tools__foot">Metrics, auth, and integrations make systems easier to trust.</p>
          </div>
        </div>
      </section>
    </SectionReveal>
  );
}
