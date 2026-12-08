import Link from "next/link";
import { Download } from "lucide-react";
import { contactLinks } from "@/lib/site-data";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer on-panel">
      <div className="container">
        <p className="footer__mark">Bikash Basaula</p>
        <p className="footer__role">Backend Software Engineer</p>

        <div className="footer__row">
          <p>&copy; {year} Er. Bikash Basaula</p>
          <ul className="footer__links">
            {contactLinks.map((item) => {
              const Icon = item.icon;
              const external = item.href.startsWith("http");

              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noreferrer" : undefined}
                    aria-label={item.label}
                  >
                    <Icon />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
            <li>
              <a href="/resume-Bikash-Basaula.pdf" download="Bikash_Basaula_Resume.pdf">
                <Download aria-hidden="true" />
                <span>Download CV</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
