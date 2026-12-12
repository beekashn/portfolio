import { ContactForm } from "@/components/contact-form";
import { SectionReveal } from "@/components/section-reveal";

export function ContactSection() {
  return (
    <SectionReveal>
      <section id="contact" className="bg-background text-foreground scroll-mt-(--header-h) py-10 min-[60.001rem]:flex min-[60.001rem]:min-h-[calc(100svh-var(--header-h)-65px)] min-[60.001rem]:items-center min-[60.001rem]:pt-16 min-[60.001rem]:pb-6" aria-labelledby="contact-title">
        <div className="mx-auto w-full max-w-(--container) px-(--gutter)">
          <div data-reveal>
            <ContactForm />
          </div>
        </div>
      </section>
    </SectionReveal>
  );
}
