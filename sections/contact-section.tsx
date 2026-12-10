import { ArrowUpRight, MapPin } from "lucide-react";
import { ContactForm } from "@/components/contact-form";
import { SectionReveal } from "@/components/section-reveal";
import { contactLinks } from "@/lib/site-data";

export function ContactSection() {
  return (
    <SectionReveal>
      <section id="contact" className="on-panel bg-card text-card-foreground mt-(--section-gap-l) scroll-mt-(--header-h) py-(--section-gap)" aria-labelledby="contact-title">
        <div className="mx-auto w-full max-w-(--container) px-(--gutter) grid grid-cols-12 items-start gap-x-(--gap-columns) gap-y-16">
          <div className="col-span-full grid gap-6 min-[60.001rem]:col-span-5 [&_h2]:text-(length:--text-display-s)">
            <h2 id="contact-title" data-reveal>
              Let&apos;s talk.
            </h2>
            <p data-reveal className="max-w-[54ch] text-(length:--text-lead) leading-[1.55] text-subtle">
              If you need help shaping backend systems, refining architecture, or delivering with more confidence,
              I&apos;d be happy to connect.
            </p>

            <ul className="mt-4 list-none border-t border-border-strong" data-reveal>
              {contactLinks.map((item) => {
                const Icon = item.icon;
                const external = item.href.startsWith("http");
                return (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target={external ? "_blank" : undefined}
                      rel={external ? "noreferrer" : undefined}
                      className="group grid min-h-17 grid-cols-[20px_minmax(0,1fr)_20px] items-center gap-x-4 border-b border-border py-3 text-foreground no-underline transition-colors hover:[&>svg:last-child]:text-signal-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"
                    >
                      <Icon />
                      <span>
                        <span className="block text-sm text-muted-foreground">{item.label}</span>
                        <span className="block group-hover:underline group-hover:decoration-signal min-w-0 font-(family-name:--font-display) text-base leading-[1.35] font-medium wrap-anywhere">{item.value}</span>
                      </span>
                      <ArrowUpRight aria-hidden="true" />
                    </a>
                  </li>
                );
              })}
              <li>
                <div className="group grid min-h-17 grid-cols-[20px_minmax(0,1fr)_20px] items-center gap-x-4 border-b border-border py-3 text-foreground no-underline transition-colors hover:[&>svg:last-child]:text-signal-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
                  <MapPin aria-hidden="true" />
                  <span>
                    <span className="block text-sm text-muted-foreground">Based in</span>
                    <span className="block group-hover:underline group-hover:decoration-signal min-w-0 font-(family-name:--font-display) text-base leading-[1.35] font-medium wrap-anywhere">Pokhara, Nepal</span>
                  </span>
                </div>
              </li>
            </ul>
          </div>

          <div data-reveal className="supports-[corner-shape:bevel]:rounded-[16px_4px] supports-[corner-shape:bevel]:[corner-shape:bevel_round_bevel_round] col-span-full rounded-lg border border-border-strong bg-secondary p-6 min-[40.001rem]:p-10 min-[60.001rem]:col-span-6 min-[60.001rem]:col-start-7 [&>h3]:text-xl [&>h3]:font-semibold [&>h3]:tracking-[-.02em] [&>p]:mt-2 [&>p]:max-w-[52ch] [&>p]:text-subtle">
            <h3>Tell me what you are building.</h3>
            <p>Send a short note about your project, team, or technical challenge and we can take it from there.</p>
            <ContactForm />
          </div>
        </div>
      </section>
    </SectionReveal>
  );
}
