import { Languages, MessagesSquare } from "lucide-react";

const topics = [
  { title: "Soft skills", icon: MessagesSquare, content: "Problem solving, communication and teamwork" },
  {
    title: "Languages",
    icon: Languages,
    content: <>Nepali&nbsp;<span>(native)</span> and English&nbsp;<span>(professional)</span></>,
  },
];

export function SoftSkillsAndLanguages({ asSections = false }: { asSections?: boolean }) {
  return topics.map(({ title, icon: Icon, content }) => asSections ? (
    <section key={title}>
      <h2>{title}</h2>
      <p>{content}</p>
    </section>
  ) : (
    <div key={title}>
      <dt><Icon aria-hidden="true" /><span>{title}</span></dt>
      <dd>{content}</dd>
    </div>
  ));
}
