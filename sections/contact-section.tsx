import { ContactForm } from "@/components/contact-form";
import { SectionReveal } from "@/components/section-reveal";
import { SiteFooter } from "@/components/site-footer";
import { contactEmail } from "@/lib/site-data";
import "@/components/contact-form.css";

export function ContactSection() {
  return (
    <SectionReveal className="contact-section">
      <section id="contact" aria-labelledby="contact-title">
        <p className="contact-index"><span className="text-signal">06</span> / Contact</p>
        <ContactForm email={contactEmail} />
      </section>
      <SiteFooter />
    </SectionReveal>
  );
}
