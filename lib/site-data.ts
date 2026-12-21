import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Cloud,
  Database,
  Server,
} from "lucide-react";
import { hasProjects } from "./projects";
import { brandIcons } from "@/components/brand-icons";

export type NavItem = {
  id: string;
  label: string;
};

export type SkillGroup = {
  title: string;
  icon: LucideIcon;
  items: { name: string; level: number }[];
};

export type TimelineItem = {
  title: string;
  meta: string;
  period: string;
  summary: string;
  bullets: string[];
};

export type ContactLink = {
  label: string;
  value: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
};

export const navItems: NavItem[] = [
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  ...(hasProjects ? [{ id: "projects", label: "Projects" }] : []),
  { id: "journey", label: "Journey" },
  { id: "contact", label: "Contact" },
];

export const stats = [
  { label: "Products shipped", value: 10 },
  { label: "Years building", value: 2 },
  { label: "Cloud & delivery tools", value: 8 },
];

export const skillGroups: SkillGroup[] = [
  {
    title: "Backend Architecture",
    icon: Server,
    items: [
      { name: "Node.js & Express", level: 94 },
      { name: "TypeScript", level: 91 },
      { name: "REST API Design", level: 92 },
      { name: "Middleware Architecture", level: 88 },
    ],
  },
  {
    title: "Data & Caching",
    icon: Database,
    items: [
      { name: "PostgreSQL", level: 90 },
      { name: "Redis / Valkey", level: 86 },
      { name: "Firebase Firestore", level: 82 },
      { name: "SQL", level: 87 },
    ],
  },
  {
    title: "Cloud & Delivery",
    icon: Cloud,
    items: [
      { name: "AWS EC2 / ECR / SSM", level: 84 },
      { name: "Docker", level: 89 },
      { name: "Nginx", level: 80 },
      { name: "GitHub Actions CI/CD", level: 83 },
    ],
  },
  {
    title: "Security & Observability",
    icon: Activity,
    items: [
      { name: "JWT / RBAC / API Keys", level: 88 },
      { name: "Prometheus / Grafana", level: 79 },
      { name: "Structured Logging", level: 85 },
      { name: "Webhooks & Stripe", level: 84 },
    ],
  },
];

export const githubUrl = "https://github.com/beekashn";

export const experience: TimelineItem[] = [
  {
    title: "Software Engineer (Backend)",
    meta: "DataInsight | Remote",
    period: "Nov 2024 - Present",
    summary:
      "Building and improving systems that support search, authentication, admin workflows, and long-term reliability.",
    bullets: [
      "Built modular APIs for search, authentication, and admin workflows.",
      "Improved reliability with structured middleware, centralized logging, and Prometheus metrics.",
      "Implemented rate limiting, caching, and monitoring for healthier day-to-day operation.",
    ],
  },
  {
    title: "Software Engineer Intern",
    meta: "DataInsight | Remote",
    period: "Aug 2024 - Nov 2024",
    summary:
      "Supported feature delivery, live issue debugging, and third-party integrations across user-facing systems.",
    bullets: [
      "Contributed to feature delivery and operational fixes.",
      "Worked on third-party integrations and debugging across live environments.",
    ],
  },
];

export const education: TimelineItem[] = [
  {
    title: "Bachelor in Electronics, Communication and Information Engineering",
    meta: "WRC, Tribhuvan University",
    period: "2019 - 2024",
    summary: "Graduated with 78.53%, building a strong technical foundation while moving steadily into software engineering.",
    bullets: ["Built engineering fundamentals while deepening practical interest in distributed systems and applied software work."],
  },
  {
    title: "Higher Secondary (Science)",
    meta: "Shree Amarsingh Secondary School",
    period: "2017 - 2019",
    summary: "Completed higher secondary education with a CGPA of 3.46.",
    bullets: [],
  },
  {
    title: "Secondary",
    meta: "Bal Mandir Secondary School",
    period: "2017",
    summary: "Completed secondary education with a GPA of 3.85.",
    bullets: [],
  },
];

export const contactLinks: ContactLink[] = [
  {
    label: "Email",
    value: "7beekash7@gmail.com",
    href: "mailto:7beekash7@gmail.com",
    icon: brandIcons.gmail,
  },
  {
    label: "LinkedIn",
    value: "linkedin.com/in/bikash-basaula-283854210",
    href: "https://linkedin.com/in/bikash-basaula-283854210",
    icon: brandIcons.linkedin,
  },
  {
    label: "GitHub",
    value: "github.com/beekashn",
    href: githubUrl,
    icon: brandIcons.github,
  },
];
