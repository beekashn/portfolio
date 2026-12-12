import { SystemMap } from "@/components/system-map";


const paths = [
  {
    kind: "request",
    name: "Requests",
    route: "Client to Nginx to the API, checked by JWT, roles and rate limits, answered from Redis or PostgreSQL.",
  },
  {
    kind: "release",
    name: "Releases and responses",
    route: "CI builds and pushes an image, AWS runs it; responses return through the proxy.",
  },
  {
    kind: "metrics",
    name: "Metrics",
    route: "The API reports to Prometheus, read in Grafana.",
  },
];

export function SystemSection() {
  return (
    <section id="system" className="flex min-h-0 scroll-mt-0 items-center border-y border-border bg-background py-(--section-gap-s) min-[60.001rem]:min-h-svh min-[60.001rem]:pt-[calc(var(--header-h)+var(--space-xl))] min-[60.001rem]:pb-10" aria-labelledby="system-title">
      <div className="mx-auto w-full max-w-(--container) px-(--gutter) grid grid-cols-1 items-center gap-10 min-[60.001rem]:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] min-[60.001rem]:gap-16 min-[72.001rem]:gap-24">
        <div className="grid content-center gap-6">
          <h2 id="system-title">How my work fits together.</h2>
          <p className="max-w-[54ch] text-(length:--text-lead) leading-[1.55] text-subtle">The backend I build, drawn as one system: every part below comes from my projects.</p>
          <ul className="mt-2 grid list-none gap-4">
            {paths.map((path) => (
              <li key={path.kind} className={`relative grid gap-1 pl-6 text-sm leading-normal text-subtle before:absolute before:top-[.6em] before:left-0 before:w-3 before:border-t-2 before:border-signal before:content-[''] [&_strong]:font-(family-name:--font-display) [&_strong]:text-base [&_strong]:font-semibold [&_strong]:text-foreground ${path.kind === "release" ? "before:border-dashed before:border-system" : path.kind === "metrics" ? "before:border-dotted before:border-muted-foreground" : ""}`}>
                <strong>{path.name}</strong>
                <span>{path.route}</span>
              </li>
            ))}
          </ul>
        </div>

        <SystemMap labelledBy="system-title" />
      </div>
    </section>
  );
}
