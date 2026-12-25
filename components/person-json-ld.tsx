import { siteUrl } from "@/lib/site-url";

const personSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Bikash Basaula",
  alternateName: "Er. Bikash Basaula",
  jobTitle: "Backend Software Engineer",
  url: siteUrl,
  image: `${siteUrl}/images/portraits/bikash.png`,
  description:
    "Backend engineer building secure, scalable systems with Node.js, TypeScript, PostgreSQL, Redis, AWS, and Stripe.",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Pokhara",
    addressCountry: "NP",
  },
  worksFor: { "@type": "Organization", name: "DataInsight" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Tribhuvan University" },
  knowsAbout: [
    "Backend Development",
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
