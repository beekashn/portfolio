import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Cloud,
  Database,
  Server,
} from "lucide-react";
import { hasProjects } from "./projects";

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
  milestone: "School" | "Higher Secondary" | "Engineering" | "Internship" | "Software Engineer";
  title: string;
  meta: string;
  period: string;
  summary: string;
  bullets: string[];
};

export const navItems: NavItem[] = [
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  ...(hasProjects ? [{ id: "projects", label: "Projects" }] : []),
  { id: "journey", label: "Journey" },
  { id: "contact", label: "Contact" },
];

export function sectionNumber(id: string) {
  return String(navItems.findIndex(item => item.id === id) + 1).padStart(2, "0");
}

export const profile = {
  name: "Bikash Basaula",
  role: "Backend Software Engineer",
  location: "Pokhara, Nepal",
  bio: "I build reliable backend systems that are easy to maintain.",
};

export const cvLink = { href: "/resume-Bikash-Basaula.pdf", download: "Bikash_Basaula_Resume.pdf" };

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
    milestone: "Software Engineer",
    title: "Software Engineer",
    meta: "DataInsight | Remote",
    period: "Nov 2024 - Present",
    summary:
      "I build search and sign-in features, improve tools for administrators, and monitor how reliably these systems run.",
    bullets: [
      "Built modular APIs for search, authentication, and admin workflows.",
      "Improved reliability with structured middleware, centralized logging, and Prometheus metrics.",
      "Implemented rate limiting, caching, and monitoring for healthier day-to-day operation.",
    ],
  },
  {
    milestone: "Internship",
    title: "Software Engineer Intern",
    meta: "DataInsight | Remote",
    period: "Aug 2024 - Nov 2024",
    summary:
      "I helped ship new features, connect third-party services, and track down bugs that users encountered in production.",
    bullets: [
      "Contributed to feature delivery and operational fixes.",
      "Worked on third-party integrations and debugging across live environments.",
    ],
  },
];

const engineeringPercentage = "78.53%";
const higherSecondaryCGPA = "3.46";
const schoolGPA = "3.85";

export const education: (TimelineItem & { grade: string })[] = [
  {
    milestone: "Engineering",
    title: "Bachelor in Electronics, Communication and Information Engineering",
    meta: "WRC, Tribhuvan University",
    period: "2019 - 2024",
    grade: engineeringPercentage,
    summary: `During my degree, I became interested in how software works across multiple computers. I graduated with ${engineeringPercentage} and pursued software engineering.`,
    bullets: ["Built engineering fundamentals while deepening practical interest in distributed systems and applied software work."],
  },
  {
    milestone: "Higher Secondary",
    title: "Higher Secondary (Science)",
    meta: "Shree Amarsingh Secondary School",
    period: "2017 - 2019",
    grade: `CGPA ${higherSecondaryCGPA}`,
    summary: `I chose science for grades 11 and 12, building on my interest in maths as I prepared to study engineering. I finished with a CGPA of ${higherSecondaryCGPA}.`,
    bullets: [],
  },
  {
    milestone: "School",
    title: "Secondary School",
    meta: "Bal Mandir Secondary School",
    period: "2017",
    grade: `GPA ${schoolGPA}`,
    summary: `I enjoyed maths, especially working through tricky problems step by step. I finished secondary school with a GPA of ${schoolGPA}.`,
    bullets: [],
  },
];

export const contactEmail = "7beekash7@gmail.com";
export const linkedinUrl = "https://linkedin.com/in/bikash-basaula-283854210";
