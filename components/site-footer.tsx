import Link from "next/link";
import { Download } from "lucide-react";
import { contactLinks } from "@/lib/site-data";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="on-panel bg-card text-card-foreground border-t border-border pt-16 pb-10">
      <div className="mx-auto w-full max-w-(--container) px-(--gutter)">
        <p className="font-(family-name:--font-display) text-(length:--text-display-s) leading-none font-semibold tracking-[-.035em] text-foreground">Bikash Basaula</p>
        <p className="mt-3 text-muted-foreground">Backend Software Engineer</p>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-border pt-6 text-sm text-muted-foreground">
          <p>&copy; {year} Er. Bikash Basaula</p>
          <ul className="flex list-none flex-wrap items-center gap-x-6 gap-y-2 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:gap-2 [&_a]:text-subtle [&_a]:no-underline [&_a]:transition-colors [&_a:hover]:text-foreground [&_a:hover]:underline [&_a:hover]:decoration-signal [&_a:hover]:underline-offset-4 [&_a:active]:text-muted-foreground [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-ring [&_svg]:size-4 [&_svg]:shrink-0">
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
