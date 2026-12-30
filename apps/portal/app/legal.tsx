import { contactEmail } from "@offers/shared";

export type Section = { title: string; text?: string; points?: string[] };

/** A public page of plain text: the privacy policy or the account deletion steps. */
export function Legal({ title, note, sections }: { title: string; note: string; sections: Section[] }) {
  return (
    <article className="prose">
      <h1>{title}</h1>
      <p className="muted">{note}</p>
      {sections.map((section) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          {section.text && <p>{section.text}</p>}
          {section.points && <ul>{section.points.map((point) => <li key={point}>{point}</li>)}</ul>}
        </section>
      ))}
      <p><a href={`mailto:${contactEmail}`} dir="ltr">{contactEmail}</a></p>
    </article>
  );
}
