import type { ReactNode } from "react";

type SectionHeadingProps = {
  id?: string;
  title: string;
  description: string;
  aside?: ReactNode;
};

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
