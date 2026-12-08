import { ArrowUpRight, MapPin } from "lucide-react";
import { ContactForm } from "@/components/contact-form";
import { SectionReveal } from "@/components/section-reveal";
import { contactLinks } from "@/lib/site-data";

export function ContactSection() {
  return (
    <SectionReveal>
      <section id="contact" className="section section--close on-panel" aria-labelledby="contact-title">
        <div className="container contact__grid">
          <div className="contact__intro">
            <h2 id="contact-title" data-reveal>
              Let&apos;s talk.
            </h2>
            <p data-reveal className="lead">
              If you need help shaping backend systems, refining architecture, or delivering with more confidence,
              I&apos;d be happy to connect.
            </p>

            <ul className="channels" data-reveal>
              {contactLinks.map((item) => {
                const Icon = item.icon;
                const external = item.href.startsWith("http");
                return (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target={external ? "_blank" : undefined}
                      rel={external ? "noreferrer" : undefined}
                      className="channel"
                    >
                      <Icon />
                      <span>
                        <span className="channel__label">{item.label}</span>
                        <span className="channel__value">{item.value}</span>
                      </span>
                      <ArrowUpRight aria-hidden="true" />
                    </a>
                  </li>
                );
              })}
              <li>
                <div className="channel">
                  <MapPin aria-hidden="true" />
                  <span>
                    <span className="channel__label">Based in</span>
                    <span className="channel__value">Pokhara, Nepal</span>
                  </span>
                </div>
              </li>
            </ul>
          </div>

          <div data-reveal className="form-panel cut">
            <h3>Tell me what you are building.</h3>
            <p>Send a short note about your project, team, or technical challenge and we can take it from there.</p>
            <ContactForm />
          </div>
        </div>
      </section>
    </SectionReveal>
  );
}
