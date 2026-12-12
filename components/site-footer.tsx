import Link from "next/link";
import { Download } from "lucide-react";
import { EyeTracker } from "@/components/eye-tracker";
import { contactLinks } from "@/lib/site-data";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-secondary text-foreground border-t border-border py-0">
      <div className="mx-auto flex w-full max-w-(--container) flex-wrap items-center justify-between gap-x-10 gap-y-4 px-(--gutter)">
        <div className="flex flex-wrap items-center gap-x-6 text-sm text-muted-foreground">
          <ul className="flex list-none flex-wrap items-center gap-x-6 gap-y-1 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:gap-2 [&_a]:text-subtle [&_a]:no-underline [&_a]:transition-colors [&_a:hover]:text-foreground [&_a:hover]:underline [&_a:hover]:decoration-signal [&_a:hover]:underline-offset-4 [&_a:active]:text-muted-foreground [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-ring [&_svg]:size-4 [&_svg]:shrink-0">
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
            <li className="flex flex-wrap items-center gap-x-3 sm:gap-x-6">
              <a href="/resume-Bikash-Basaula.pdf" download="Bikash_Basaula_Resume.pdf">
                <Download aria-hidden="true" />
                <span>Download CV</span>
              </a>
              <span className="text-xs sm:text-sm">&copy; {year} Er. Bikash Basaula</span>
            </li>
          </ul>
        </div>

        <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start sm:gap-4">
          <div className="footer-eye shrink-0"><EyeTracker size={96} follow={25} bounce={5} within="body" /></div>
          <div className="min-w-0">
            <p className="font-(family-name:--font-display) text-lg leading-none font-semibold tracking-[-.02em] text-foreground">Bikash Basaula</p>
            <p className="mt-1 text-sm text-muted-foreground">Backend Software Engineer</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

