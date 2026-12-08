import type { ReactNode } from "react";

type SectionHeadingProps = {
  id?: string;
  title: string;
  description: string;
  /** Optional companion on the right: a link, a short list. */
  aside?: ReactNode;
};

/**
 * A section opens on its heading: the subject in the first words, one line
 * beneath it, and at most one companion on the right. No label above it.
 */
export function SectionHeading({ id, title, description, aside }: SectionHeadingProps) {
  return (
    <div className="section-head">
      <div data-reveal className="section-head__main">
        <h2 id={id}>{title}</h2>
        <p className="lead">{description}</p>
      </div>
      {aside ? (
        <div data-reveal className="section-head__side">
          {aside}
        </div>
      ) : null}
    </div>
  );
}
