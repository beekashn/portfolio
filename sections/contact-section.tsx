import { ContactForm } from "@/components/contact-form";
import { SectionReveal } from "@/components/section-reveal";
import { SiteFooter } from "@/components/site-footer";
import { contactEmail, sectionNumber } from "@/lib/site-data";
import "@/components/contact-form.css";

export function ContactSection() {
  return (
    <SectionReveal className="contact-section">
      <section id="contact" aria-labelledby="contact-title">
        <p className="contact-index"><span className="text-signal">{sectionNumber("contact")}</span> / Contact</p>
        <ContactForm email={contactEmail} />
      </section>
      <SiteFooter />
    </SectionReveal>
  );
}
