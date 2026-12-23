import { ArrowDown, ArrowUpRight } from "lucide-react";
import { githubUrl, linkedinUrl } from "@/lib/site-data";

export function SiteFooter() {
  return (
    <footer className="contact-footer">
      <span>&copy; {new Date().getFullYear()} Bikash Basaula</span>
      <nav aria-label="Footer">
        <a href={githubUrl} target="_blank" rel="noreferrer">
          GitHub <ArrowUpRight aria-hidden="true" />
        </a>
        <a href={linkedinUrl} target="_blank" rel="noreferrer">
          LinkedIn <ArrowUpRight aria-hidden="true" />
        </a>
        <a href="/resume-Bikash-Basaula.pdf" download="Bikash_Basaula_Resume.pdf">
          Download CV <ArrowDown aria-hidden="true" />
        </a>
      </nav>
    </footer>
  );
}
