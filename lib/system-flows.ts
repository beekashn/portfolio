import {
  Activity, Bell, Cloud, Gauge, Globe, HardDrive, KeyRound, ListOrdered,
  Logs, Mail, Network, Route, Server, ShieldCheck, Waypoints, Workflow,
} from "lucide-react";
import { brandIcons } from "@/components/brand-icons";

export const services = {
  client: { name: "Client", Icon: Globe },
  dns: { name: "DNS", Icon: Network },
  cdn: { name: "CDN", Icon: Cloud },
  waf: { name: "WAF", Icon: ShieldCheck },
  gateway: { name: "API Gateway", Icon: brandIcons.nginx },
  jwt: { name: "JWT", Icon: brandIcons.jwt },
  limiter: { name: "Rate limit", Icon: Gauge },
  lb: { name: "Load balancer", Icon: Waypoints },
  a: { name: "API A", Icon: null },
  b: { name: "API B", Icon: null },
  redis: { name: "Redis", Icon: brandIcons.redis },
  db: { name: "PostgreSQL", Icon: brandIcons.postgresql },
  actions: { name: "Actions", Icon: brandIcons.githubActions },
  docker: { name: "Docker", Icon: brandIcons.docker },
  ecr: { name: "ECR", Icon: brandIcons.aws },
  ec2: { name: "EC2", Icon: Server },
  ssm: { name: "SSM", Icon: KeyRound },
  queue: { name: "Queue", Icon: ListOrdered },
  worker: { name: "Worker", Icon: Workflow },
  storage: { name: "Object storage", Icon: HardDrive },
  email: { name: "Email", Icon: Mail },
  prometheus: { name: "Prometheus", Icon: brandIcons.prometheus },
  grafana: { name: "Grafana", Icon: brandIcons.grafana },
  collector: { name: "OpenTelemetry", Icon: Activity },
  logs: { name: "Logs", Icon: Logs },
  traces: { name: "Traces", Icon: Route },
  alerts: { name: "Alerts", Icon: Bell },
};

export type Service = keyof typeof services;
export type Instance = "a" | "b";
type Step = [from: Service, to: Service, detail: string, event?: "route" | "read" | "write"];
type Position = [number, number];
type Connection = [Service, Service, number, number, string?];

function diagram(points: Partial<Record<Service, Position>>, connections: Connection[]) {
  const nodes = (Object.keys(points) as Service[]).map(id => {
    const [x, y] = points[id]!;
    return { id, x, y, ...services[id] };
  });
  const links = connections.map(([a, b, cx, cy, label]) => {
    const [x1, y1] = points[a]!;
    const [x2, y2] = points[b]!;
    return {
      a, b, label,
      d: `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`,
      x: (x1 + 2 * cx + x2) / 4,
      y: (y1 + 2 * cy + y2) / 4,
      offset: Math.max(-.5, Math.min(.5, (y2 - y1) / (x2 - x1) / 3)),
    };
  });
  return { nodes, links };
}

export const diagrams = {
  request: diagram({
    client: [0, 46], dns: [11, 9], cdn: [14, 80], waf: [21, 37],
    gateway: [36, 55], jwt: [40, 9], limiter: [48, 83], lb: [57, 28],
    a: [76, 10], b: [72, 73], redis: [100, 29], db: [100, 81],
  }, [
    ["client", "dns", 0, 12, "Resolve"],
    ["client", "cdn", 1, 80, "HTTPS"],
    ["cdn", "waf", 24, 74, "Inspect"],
    ["waf", "gateway", 32, 28, "Origin"],
    ["gateway", "jwt", 32, 20, "Verify"],
    ["gateway", "limiter", 45, 60, "Quota"],
    ["gateway", "lb", 50, 62, "Route"],
    ["lb", "a", 62, 8],
    ["lb", "b", 57, 70],
    ["a", "redis", 93, 7, "Cache"],
    ["b", "redis", 93, 63],
    ["a", "db", 79, 65],
    ["b", "db", 87, 92, "SQL"],
  ]),
  deploy: diagram({
    actions: [0, 58], docker: [15, 15], ecr: [32, 44], ec2: [51, 27],
    ssm: [43, 81], a: [75, 10], b: [74, 76], lb: [99, 43],
  }, [
    ["actions", "docker", 2, 16, "Build"],
    ["docker", "ecr", 29, 9, "Push"],
    ["ecr", "ec2", 45, 50, "Pull"],
    ["ec2", "ssm", 55, 71, "Config"],
    ["ec2", "a", 61, 4, "Release"],
    ["ec2", "b", 55, 74],
    ["lb", "a", 94, 9, "Health"],
    ["lb", "b", 98, 79, "Health"],
  ]),
  jobs: diagram({
    a: [1, 18], b: [1, 77], queue: [25, 42], worker: [49, 60],
    db: [61, 10], storage: [79, 80], email: [100, 32],
  }, [
    ["a", "queue", 21, 7, "Publish"],
    ["b", "queue", 22, 80],
    ["queue", "worker", 37, 72, "Consume"],
    ["worker", "db", 47, 11, "Read"],
    ["worker", "storage", 63, 91, "Upload"],
    ["worker", "email", 72, 20, "Notify"],
  ]),
  metrics: diagram({
    a: [1, 12], b: [1, 76], prometheus: [33, 24], collector: [36, 76],
    logs: [67, 51], traces: [73, 83], alerts: [55, 8], grafana: [100, 39],
  }, [
    ["prometheus", "a", 18, 2, "/metrics"],
    ["prometheus", "b", 10, 32],
    ["collector", "a", 34, 50],
    ["collector", "b", 18, 93, "OTLP"],
    ["collector", "logs", 56, 43, "Logs"],
    ["collector", "traces", 58, 96, "Traces"],
    ["prometheus", "alerts", 44, 4, "Rules"],
    ["grafana", "prometheus", 79, 23, "PromQL"],
    ["grafana", "logs", 85, 60],
    ["grafana", "traces", 99, 79],
  ]),
};

export type Action = keyof typeof diagrams;
export const outcomes = {
  request: { status: "200 OK", tone: "green" },
  unauthorized: { status: "401 Unauthorized", tone: "amber" },
  limited: { status: "429 Too Many Requests", tone: "amber" },
  error: { status: "500 Internal Server Error", tone: "red" },
};
export type Outcome = keyof typeof outcomes;

const edge: Step[] = [
  ["client", "dns", "The client looks up the API hostname."],
  ["dns", "client", "DNS returns the address of a CDN edge endpoint."],
  ["client", "cdn", "The client sends an HTTPS request with an access token."],
  ["cdn", "waf", "The CDN bypasses shared caching for this private request."],
  ["waf", "gateway", "The web application firewall checks the request before Nginx routes it."],
  ["gateway", "jwt", "The gateway verifies the token signature and expiry."],
];
const quota: Step[] = [
  ["jwt", "gateway", "The token is valid and the user’s role permits access."],
  ["gateway", "limiter", "The gateway checks the user’s remaining request quota."],
];
const backToClient: Step[] = [
  ["gateway", "waf", "The gateway forwards the response with security headers."],
  ["waf", "cdn", "The response passes back through the edge firewall."],
  ["cdn", "client", "The CDN returns the private response over HTTPS."],
];

function requestFlow(outcome: Outcome, api: Instance, cached: boolean) {
  const steps = [...edge];
  const reply = [...backToClient];
  let result: string;
  if (outcome === "unauthorized") {
    result = "A valid token is required.";
    reply.unshift(["jwt", "gateway", "The token is invalid. The gateway rejects the request."]);
  } else if (outcome === "limited") {
    result = "Wait for the request limit to reset before retrying.";
    steps.push(...quota);
    reply.unshift(["limiter", "gateway", "The quota is exhausted. The gateway sets Retry-After."]);
  } else {
    const name = services[api].name;
    steps.push(...quota,
      ["limiter", "gateway", "The request is within the limit."],
      ["gateway", "lb", "The gateway routes the request to the API pool."],
      ["lb", api, `Round-robin routing selects ${name} from the healthy instances.`, "route"],
    );
    if (outcome === "error") {
      result = "The API could not complete the request.";
    } else {
      steps.push([api, "redis", "The API looks up the request key in the shared cache.", "read"]);
      if (cached) {
        result = `${name} served the cached result from Redis.`;
        steps.push(["redis", api, "Cache hit. The API skips PostgreSQL."]);
      } else {
        result = `${name} served the result from PostgreSQL.`;
        steps.push(
          ["redis", api, "Cache miss. Redis has no value for this key."],
          [api, "db", "The API runs a SELECT query in PostgreSQL."],
          ["db", api, "PostgreSQL returns the matching rows."],
          [api, "redis", "The API caches the result for 60 seconds.", "write"],
          ["redis", api, "Redis confirms the write. Both API instances can reuse the result."],
        );
      }
    }
    reply.unshift(
      [api, "lb", outcome === "error" ? "The API returns a safe error response." : "The API returns JSON."],
      ["lb", "gateway", "The load balancer sends the response back to the gateway."],
    );
  }
  return { steps: [...steps, ...reply], responseAt: steps.length, result };
}

function release(api: Instance): Step[] {
  return [
    ["lb", api, "The balancer drains existing requests before updating this instance."],
    ["ec2", api, "EC2 starts the new container while the other instance serves traffic."],
    ["lb", api, "The load balancer checks the new container’s readiness endpoint."],
    [api, "lb", "The health check passes. The instance rejoins the pool."],
  ];
}

const deploy: Step[] = [
  ["actions", "docker", "GitHub Actions starts the container build."],
  ["docker", "ecr", "The pipeline tags the image and pushes it to Amazon ECR."],
  ["ec2", "ecr", "The EC2 hosts request the release by tag."],
  ["ecr", "ec2", "ECR delivers the Docker image layers."],
  ["ec2", "ssm", "The hosts request configuration from AWS Systems Manager."],
  ["ssm", "ec2", "Systems Manager returns the runtime configuration."],
  ...release("a"),
  ...release("b"),
];

function job(api: Instance): Step[] {
  return [
    [api, "queue", "The API queues a report and returns 202 Accepted to the client."],
    ["queue", "worker", "A worker claims the job and checks its idempotency key."],
    ["worker", "db", "The worker reads the data needed for the report."],
    ["db", "worker", "PostgreSQL returns the report rows."],
    ["worker", "storage", "The worker generates the report and uploads it to private object storage."],
    ["storage", "worker", "Storage confirms the upload and returns the object key."],
    ["worker", "email", "The worker sends a time-limited download link by email."],
    ["worker", "queue", "The worker acknowledges the completed job."],
  ];
}

function observe(api: Instance): Step[] {
  return [
    ["prometheus", api, "Prometheus scrapes the API’s /metrics endpoint."],
    [api, "prometheus", "The API reports request counts, errors and response times."],
    [api, "collector", "The API exports structured logs and request traces over OTLP."],
  ];
}

const metrics: Step[] = [
  ...observe("a"),
  ...observe("b"),
  ["collector", "logs", "The collector forwards logs with their trace IDs."],
  ["collector", "traces", "The tracing backend stores spans for each request."],
  ["grafana", "prometheus", "Grafana queries request latency and error rates."],
  ["prometheus", "grafana", "Prometheus returns the time series for the dashboard."],
  ["grafana", "logs", "Grafana queries the logs for failed requests."],
  ["grafana", "traces", "A trace ID links the error to the affected request."],
  ["prometheus", "alerts", "An elevated error rate triggers an alert in this example."],
];

type Flow = { steps: Step[]; responseAt?: number; result: string };

export function getFlow(action: Action, outcome: Outcome, api: Instance, cached: boolean): Flow {
  switch (action) {
    case "request": return requestFlow(outcome, api, cached);
    case "deploy": return { steps: deploy, result: "Deployment complete. Both instances passed their health checks." };
    case "jobs": return { steps: job(api), result: "Report stored. Download link sent." };
    case "metrics": return { steps: metrics, result: "Metrics collected. The error-rate alert is active." };
  }
}
