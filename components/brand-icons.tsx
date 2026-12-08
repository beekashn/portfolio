import type { CSSProperties, ComponentType, SVGProps } from "react";
import { Blocks, Database, Logs, Waypoints } from "lucide-react";
import { FaAws, FaLinkedin } from "react-icons/fa";
import {
  SiDocker,
  SiExpress,
  SiFirebase,
  SiGithub,
  SiGithubactions,
  SiGmail,
  SiGrafana,
  SiJsonwebtokens,
  SiJavascript,
  SiMongodb,
  SiMysql,
  SiNextdotjs,
  SiNginx,
  SiNodedotjs,
  SiPostgresql,
  SiPostman,
  SiPrometheus,
  SiReact,
  SiSendgrid,
  SiStripe,
  SiTailwindcss,
  SiTypescript,
  SiVite,
} from "react-icons/si";
import { DiRedis } from "react-icons/di";

type IconProps = SVGProps<SVGSVGElement>;
type SharedIcon = ComponentType<IconProps & { style?: CSSProperties }>;

/**
 * Tool and platform marks in their brand colours, read from the --brand-*
 * tokens in globals.css. Marks without a colour of their own (GitHub,
 * Express, Next.js and the generic ones) draw in `currentColor`, so they
 * follow the text around them in light and dark mode.
 */
function mark(Icon: SharedIcon, token?: string, fallback?: string) {
  return function BrandIcon({ style, ...props }: IconProps & { style?: CSSProperties }) {
    return (
      <Icon
        aria-hidden="true"
        focusable="false"
        {...props}
        style={token ? { color: `var(${token}, ${fallback})`, ...style } : style}
      />
    );
  };
}

export const brandIcons = {
  aws: mark(FaAws, "--brand-aws", "#FF9900"),
  docker: mark(SiDocker, "--brand-docker", "#2496ED"),
  express: mark(SiExpress),
  firebase: mark(SiFirebase, "--brand-firebase", "#FFCA28"),
  github: mark(SiGithub),
  githubActions: mark(SiGithubactions, "--brand-github-actions", "#2088FF"),
  gmail: mark(SiGmail, "--brand-gmail", "#EA4335"),
  grafana: mark(SiGrafana, "--brand-grafana", "#F46800"),
  javascript: mark(SiJavascript, "--brand-javascript", "#F7DF1E"),
  jwt: mark(SiJsonwebtokens, "--brand-jwt", "#D63AFF"),
  linkedin: mark(FaLinkedin, "--brand-linkedin", "#0A66C2"),
  logging: mark(Logs),
  middleware: mark(Blocks),
  mongodb: mark(SiMongodb, "--brand-mongodb", "#47A248"),
  mysql: mark(SiMysql, "--brand-mysql", "#4479A1"),
  nextjs: mark(SiNextdotjs),
  nginx: mark(SiNginx, "--brand-nginx", "#009639"),
  nodejs: mark(SiNodedotjs, "--brand-nodejs", "#5FA04E"),
  postgresql: mark(SiPostgresql, "--brand-postgresql", "#4169E1"),
  postman: mark(SiPostman, "--brand-postman", "#FF6C37"),
  prometheus: mark(SiPrometheus, "--brand-prometheus", "#E6522C"),
  react: mark(SiReact, "--brand-react", "#61DAFB"),
  redis: mark(DiRedis, "--brand-redis", "#DC382D"),
  rest: mark(Waypoints),
  sendgrid: mark(SiSendgrid, "--brand-sendgrid", "#51A9E3"),
  stripe: mark(SiStripe, "--brand-stripe", "#635BFF"),
  sql: mark(Database),
  tailwindcss: mark(SiTailwindcss, "--brand-tailwindcss", "#06B6D4"),
  typescript: mark(SiTypescript, "--brand-typescript", "#3178C6"),
  vite: mark(SiVite, "--brand-vite", "#8B5CF6"),
} as const;
