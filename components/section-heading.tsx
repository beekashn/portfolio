import type { ReactNode } from "react";

type SectionHeadingProps = {
  id?: string;
  title: string;
  description: string;
  aside?: ReactNode;
};

export function SectionHeading({ id, title, description, aside }: SectionHeadingProps) {
  return (
    <div className="mb-16 grid grid-cols-12 items-end gap-x-(--gap-columns) gap-y-6">
      <div data-reveal className="col-span-full grid gap-4 min-[60.001rem]:col-span-7">
        <h2 id={id}>{title}</h2>
        <p className="max-w-[54ch] text-(length:--text-lead) leading-[1.55] text-subtle">{description}</p>
      </div>
      {aside ? (
        <div data-reveal className="col-span-full min-[60.001rem]:col-start-9 min-[60.001rem]:col-span-4">
          {aside}
        </div>
      ) : null}
    </div>
  );
}
