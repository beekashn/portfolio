import { siteUrl } from "@/lib/site-url";

const personSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Bikash Basaula",
  alternateName: "Er. Bikash Basaula",
  jobTitle: "Software Engineer",
  url: siteUrl,
  image: `${siteUrl}/images/portraits/bikash.png`,
  description:
    "Software engineer building full-stack web applications with React, Next.js, TypeScript and Node.js.",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Pokhara",
    addressCountry: "NP",
  },
  worksFor: { "@type": "Organization", name: "DataInsight" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Tribhuvan University" },
  knowsAbout: [
    "React",
    "Next.js",
    "Full-stack web development",
    "Stripe",
    "Node.js",
    "TypeScript",
    "PostgreSQL",
    "Redis",
    "AWS",
    "Docker",
    "CI/CD",
    "System Design",
  ],
  sameAs: [
    "https://github.com/beekashn",
    "https://linkedin.com/in/bikash-basaula-283854210",
  ],
};

export function PersonJsonLd() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
    />
  );
}
