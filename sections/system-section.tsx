import { SystemMap } from "@/components/system-map";

/**
 * A full screen right under the hero: the system map at size, with the
 * three paths it draws spelled out beside it in words.
 */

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
    <section id="system" className="system" aria-labelledby="system-title">
      <div className="container system__inner">
        <div className="system__head">
          <h2 id="system-title">How my work fits together.</h2>
          <p className="lead">The backend I build, drawn as one system: every part below comes from my projects.</p>
          <ul className="system__paths">
            {paths.map((path) => (
              <li key={path.kind} className={`system__path system__path--${path.kind}`}>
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
