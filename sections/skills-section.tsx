import type { ComponentType, SVGProps } from "react";
import type { LucideIcon } from "lucide-react";
import { Activity, Database, GitBranch, Globe, ShieldCheck, Zap } from "lucide-react";
import { brandIcons } from "@/components/brand-icons";
import { SectionHeading } from "@/components/section-heading";
import { SectionReveal } from "@/components/section-reveal";

type IconProps = SVGProps<SVGSVGElement>;

const focusAreas = [
  { label: "System Design", value: "Services, queues, scaling, resilience" },
  { label: "Release Flow", value: "Containers, cloud, routing, delivery" },
  { label: "Stability", value: "Observability, caching, and safer rollouts" },
];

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
    <ul className="flex list-none flex-wrap gap-2">
      {items.map((item) => {
        const Icon = techIcons[item] ?? brandIcons.nodejs;
        return (
          <li key={item} className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded border border-border bg-background px-2.5 font-(family-name:--font-display) text-sm leading-none font-medium text-subtle [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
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
      <section id="skills" className="mt-(--section-gap-s) scroll-mt-(--header-h) border-y border-border bg-secondary py-(--section-gap-s)" aria-labelledby="skills-title">
        <div className="mx-auto w-full max-w-(--container) px-(--gutter)">
          <SectionHeading
            id="skills-title"
            title="Tools I trust in production."
            description="The stack at the center of my backend work, with the surrounding tools organized by how they help me build, deliver, and keep systems understandable."
            aside={
              <div className="[&_h3]:text-lg [&_h3]:font-semibold [&_h3]:tracking-[-.01em] [&_ol]:mt-3 [&_ol]:list-none [&_ol]:border-t [&_ol]:border-border-strong [&_ol]:[counter-reset:focus] [&_li]:grid [&_li]:grid-cols-[28px_minmax(0,1fr)] [&_li]:border-b [&_li]:border-border [&_li]:py-3 [&_li]:[counter-increment:focus] [&_li]:before:font-(family-name:--font-display) [&_li]:before:text-sm [&_li]:before:font-medium [&_li]:before:text-system [&_li]:before:tabular-nums [&_li]:before:content-[counter(focus)] [&_strong]:block [&_strong]:font-(family-name:--font-display) [&_strong]:font-semibold [&_strong]:text-foreground [&_span]:text-sm [&_span]:text-muted-foreground">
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
            <div className="mb-4 flex items-baseline justify-between gap-4 [&_h3]:font-semibold">
              <h3>Backend foundation</h3>
            </div>
            <ul className="grid list-none grid-cols-1 border-t border-l border-t-border-strong border-l-border min-[40.001rem]:grid-cols-2 min-[60.001rem]:grid-cols-3 [&_li]:grid [&_li]:min-h-33 [&_li]:content-start [&_li]:gap-2 [&_li]:border-r [&_li]:border-b [&_li]:border-border [&_li]:p-6 [&_h4]:flex [&_h4]:items-center [&_h4]:gap-3 [&_h4]:text-lg [&_h4]:font-semibold [&_svg]:size-4.5 [&_svg]:shrink-0 [&_svg]:text-system [&_p]:text-base [&_p]:text-muted-foreground">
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

          <div className="mt-16 border-t border-border-strong" data-reveal>
            <div className="grid grid-cols-12 gap-x-(--gap-columns) gap-y-4 border-b border-border py-6 [&_h3]:col-span-full [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:tracking-[-.01em] [&_ul]:col-span-full [&_p]:col-span-full [&_p]:text-sm [&_p]:text-subtle min-[60.001rem]:[&_h3]:col-span-3 min-[60.001rem]:[&_ul]:col-span-6 min-[60.001rem]:[&_p]:col-span-3">
              <h3>Frameworks and platform tools</h3>
              <ToolChips items={platformLane} />
              <p>Node.js, TypeScript, PostgreSQL, and Redis lead my work.</p>
            </div>
            <div className="grid grid-cols-12 gap-x-(--gap-columns) gap-y-4 border-b border-border py-6 [&_h3]:col-span-full [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:tracking-[-.01em] [&_ul]:col-span-full [&_p]:col-span-full [&_p]:text-sm [&_p]:text-subtle min-[60.001rem]:[&_h3]:col-span-3 min-[60.001rem]:[&_ul]:col-span-6 min-[60.001rem]:[&_p]:col-span-3">
              <h3>Shipping, visibility, and safeguards</h3>
              <ToolChips items={deliveryLane} />
              <p>Docker, AWS, Nginx, and Actions keep releases smooth.</p>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Metrics, auth, and integrations make systems easier to trust.</p>
          </div>
        </div>
      </section>
    </SectionReveal>
  );
}
