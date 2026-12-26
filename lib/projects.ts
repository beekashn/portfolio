import type { brandIcons } from "@/components/brand-icons";
import type { IllustrationName } from "@/sections/project-illustration";

export type Project = {
  id: string;
  title: string;
  illustration: IllustrationName;
  color: `#${string}`;
  description: string;
  stack: { name: string; icon?: keyof typeof brandIcons; shortName?: string }[];
  highlights: { title: string; description: string }[];
};

// Array order sets the orbit. The first three tools with icons appear in the preview.
export const projects: Project[] = [
  {
    id: "properties-api",
    title: "Properties API",
    illustration: "properties",
    color: "#ff914f",
    stack: [
      { name: "Node.js", icon: "nodejs" },
      { name: "Express.js" },
      { name: "TypeScript" },
      { name: "PostgreSQL", icon: "postgresql" },
      { name: "Redis/Valkey", shortName: "Redis", icon: "redis" },
      { name: "JWT" },
      { name: "Prometheus" },
    ],
    description:
      "I built property search with cached results and per-user rate limits.",
    highlights: [
      { title: "Request middleware", description: "I validate JWTs, set security headers, trace requests and handle errors in one place." },
      { title: "Rate limiting", description: "I limit requests by user, API key and IP address to keep the API stable under load." },
      { title: "Caching and metrics", description: "I set expiry times for cached Redis results and expose metrics through Prometheus." },
    ],
  },
  {
    id: "interactive-portfolio",
    title: "Interactive Portfolio Website",
    illustration: "portfolio",
    color: "#20b99b",
    stack: [
      { name: "Next.js", icon: "nextjs" },
      { name: "React", icon: "react" },
      { name: "TypeScript", icon: "typescript" },
      { name: "Tailwind CSS", icon: "tailwindcss" },
      { name: "GSAP" },
      { name: "Motion" },
    ],
    description:
      "I built this site so you can explore my projects or switch to a printable résumé.",
    highlights: [
      { title: "Project navigation", description: "Swipe, click or use the arrow keys to explore projects." },
      { title: "Pokhara sky", description: "Check the local weather or drag the sun to see the sky change." },
      { title: "Accessibility", description: "The site supports reduced motion and a printable Focus Mode." },
    ],
  },
  {
    id: "aws-pipeline",
    title: "AWS CI/CD Pipeline",
    illustration: "pipeline",
    color: "#42aaff",
    stack: [
      { name: "GitHub Actions", icon: "githubActions" },
      { name: "Docker", icon: "docker" },
      { name: "AWS EC2/ECR/SSM", shortName: "AWS", icon: "aws" },
      { name: "Nginx" },
    ],
    description:
      "I automated Docker builds and releases from GitHub to Amazon EC2.",
    highlights: [
      { title: "Container builds", description: "GitHub Actions builds Docker images and publishes them to Amazon ECR." },
      { title: "Deployment", description: "I deploy to EC2 and manage runtime configuration through AWS Systems Manager." },
      { title: "HTTPS", description: "Nginx terminates HTTPS connections before forwarding requests to the application." },
    ],
  },
  {
    id: "tenant-payments",
    title: "Tenant Portal Payments",
    illustration: "payments",
    color: "#a38aff",
    stack: [
      { name: "Next.js API Routes" },
      { name: "Stripe", icon: "stripe" },
      { name: "Firebase Firestore", shortName: "Firestore", icon: "firebase" },
      { name: "SendGrid", icon: "sendgrid" },
    ],
    description:
      "I used Stripe events to update payment records and email tenants.",
    highlights: [
      { title: "Checkout", description: "I use Stripe Checkout for payments and webhooks to track status changes." },
      { title: "Transaction records", description: "Each payment update is saved to the transaction record in Firestore." },
      { title: "Email updates", description: "SendGrid emails tenants when their payment status changes." },
    ],
  },
];

export const hasProjects = projects.length > 0;
