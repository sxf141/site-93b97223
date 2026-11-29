// Shared page primitives: approved-copy rendering (inline links, bold),
// section blocks, tables, FAQ, and the few page-level styles the recipe
// doesn't carry. Server-side only; client tools never import this file.
import type { ReactNode } from "react";
import type { PageSection } from "@/lib/content";

export type { PageSection } from "@/lib/content";

type FaqEntry = { question: string; answer: string };
type SectionItem = NonNullable<PageSection["items"]>[number];
type SectionRow = NonNullable<PageSection["table"]>["rows"][number];

// The approved copy uses exactly two inline marks: [text](href) and **bold**.
// Everything else is plain text, so nothing in the page invents markup.
export function inlineCopy(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      out.push(
        <a key={`${keyBase}-${i++}`} href={m[2]}>
          {m[1]}
        </a>,
      );
    } else {
      out.push(<strong key={`${keyBase}-${i++}`}>{m[3]}</strong>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Rich({ text, className }: { text?: string; className?: string }) {
  if (!text) return null;
  const paras = text.split(/\n\n+/).filter(Boolean);
  return (
    <div className={className}>
      {paras.map((p, i) => (
        <p key={i}>{inlineCopy(p, `p${i}`)}</p>
      ))}
    </div>
  );
}

// One section of approved copy, rendered by shape (body / steps / items /
// table) so the owner can reorder sections without touching code.
export function SectionBlock({ s }: { s: PageSection }) {
  return (
    <section className="section" id={s.id || undefined}>
      <div className="section-head">
        <h2>{s.title}</h2>
      </div>
      <Rich text={s.body} className="prose" />
      {s.steps && s.steps.length > 0 && (
        <ol className="plain-steps">
          {s.steps.map((st, i) => (
            <li key={i}>
              <span className="step-title">{st.title}</span>
              <p>{inlineCopy(st.body, `st${i}`)}</p>
            </li>
          ))}
        </ol>
      )}
      {s.items && s.items.length > 0 && (
        <div className="cards-grid">
          {s.items.map((it) => (
            <article className="card" key={it.title}>
              {itImageSrc(it) && (
                <img
                  className="card-image"
                  src={itImageSrc(it)}
                  alt={itImageAlt(it)}
                  loading="lazy"
                />
              )}
              <h3 className="card-title">{it.title}</h3>
              <Rich text={it.body} className="card-body" />
            </article>
          ))}
        </div>
      )}
      {s.table && <TableBlock table={s.table} />}
    </section>
  );
}

function itemImage(it: SectionItem): { src?: string; alt?: string } {
  return (it as unknown as { image?: { src?: string; alt?: string } }).image ?? {};
}

function itImageSrc(it: SectionItem): string | undefined {
  return itemImage(it).src;
}

function itImageAlt(it: SectionItem): string {
  return itemImage(it).alt ?? it.title;
}

function TableBlock({ table }: { table: NonNullable<PageSection["table"]> }) {
  const rows = table.rows as SectionRow[];
  // A table whose rows carry a check date states it once, beside the table.
  const observed = rows
    .map((r) => (r as unknown as { observedAt?: string }).observedAt)
    .filter((d): d is string => Boolean(d))
    .sort();
  const stand = observed.length > 0 ? observed[observed.length - 1] : undefined;
  return (
    <>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {table.columns.map((c, i) => (
                <th key={i} scope="col">
                  {inlineCopy(c, `c${i}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const source = (row as unknown as { sourceUrl?: string }).sourceUrl;
              return (
                <tr key={i}>
                  {row.cells.map((cell, j) =>
                    j === 0 ? (
                      <th key={j} scope="row">
                        {inlineCopy(cell, `r${i}c0`)}
                        {source ? (
                          <>
                            {" "}
                            <a className="quiet-link row-source" href={source}>
                              Quelle
                            </a>
                          </>
                        ) : null}
                      </th>
                    ) : (
                      <td key={j}>{inlineCopy(cell, `r${i}c${j}`)}</td>
                    ),
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {stand && (
        <p className="table-note">
          Stand: <time dateTime={stand}>{new Date(stand).toLocaleDateString("de-DE")}</time>
        </p>
      )}
    </>
  );
}

export function FaqBlock({ faq, label }: { faq?: FaqEntry[]; label?: string }) {
  if (!faq || faq.length === 0) return null;
  return (
    <section className="section" id="haeufige-fragen">
      {label && (
        <div className="section-head">
          <h2>{label}</h2>
        </div>
      )}
      <div className="faq-list">
        {faq.map((f) => (
          <details className="faq-item" key={f.question}>
            <summary className="faq-q">{f.question}</summary>
            <div className="faq-a">
              <Rich text={f.answer} />
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

// Legal/reading pages: the same section stream without cards or tables.
export function LegalSections({ sections }: { sections?: PageSection[] }) {
  return (
    <div className="stack-lg">
      {(sections ?? []).map((s) => (
        <section className="section" key={s.id || s.title} id={s.id || undefined}>
          <div className="section-head">
            <h2>{s.title}</h2>
          </div>
          <Rich text={s.body} className="prose" />
        </section>
      ))}
    </div>
  );
}

// Page-level styles for pieces the recipe doesn't carry. Literal colours,
// matched to the design tokens (ink #14261F, accent #0B6B4E, 6px radius).
const PAGE_CSS = `
.media { margin: 0; border: 1px solid rgba(20,38,31,.14); border-radius: 6px; background: #fff; overflow: hidden; }
.media img { display: block; width: 100%; height: auto; }
.media-caption { padding: 10px 14px 12px; font-size: 13px; color: var(--muted); }
.datenspur { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.datenspur li { padding-left: 22px; position: relative; font-size: 16px; line-height: 1.5; color: rgba(20,38,31,.8); }
.datenspur li::before { content: ""; position: absolute; left: 4px; top: 7px; width: 9px; height: 9px; border-radius: 2px; background: #0B6B4E; }
.card { background: #fff; border: 1px solid rgba(20,38,31,.14); border-radius: 6px; padding: 18px 20px; }
.card-image { width: 100%; height: auto; border-radius: 4px; margin-bottom: 12px; }
.card-body p { margin: 0; font-size: 16px; line-height: 1.55; color: rgba(20,38,31,.78); }
.reading-col { max-width: 780px; margin-inline: auto; }
.impressum-card { background: #fff; border: 1px solid rgba(20,38,31,.14); border-radius: 6px; padding: 24px 28px; }
.plans-3 { max-width: none; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.plans-note { margin: 18px 0 0; font-size: 14px; color: var(--muted); }
.plan-body p { margin: 12px 0 0; font-size: 14px; line-height: 1.55; color: rgba(20,38,31,.78); }
.row-source { font-size: 12.5px; }
@media (max-width: 980px) {
  .plans-3 { grid-template-columns: 1fr; }
}

/* One reading measure: every running-text block below the first screen sits
   in the same centred 720px column, on every page. */
.section-head { max-width: 720px; margin-inline: auto; }
.prose { max-width: 720px; margin-inline: auto; }
.plain-steps { max-width: 720px; margin-inline: auto; }
.faq-list { max-width: 720px; margin-inline: auto; }
.reading-col { max-width: 720px; }

/* The tool section's figure — the form's field→BT map — sits beside its text
   as a true two-column grid; on a phone it stacks under the text. */
.section-split { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: var(--sp-6); align-items: start; }
.section-split .section-head, .section-split .prose { max-width: none; margin-inline: 0; }
/* Sections are grid items of the page stack; without a zero floor a wide
   table's min-content stretches every section past the viewport. */
.section { min-width: 0; }
.split-figure { margin: 0; }
.split-figure .table-wrap { border: 1px solid var(--edge-soft); border-radius: 6px; background: #fff; }
@media (max-width: 700px) {
  .hero-flow { display: flex; flex-direction: column; }
  .hero-flow > .lede, .hero-flow > .cluster { order: 2; }
  .hero-flow > .page-grid { order: 1; }
  .section-split { grid-template-columns: minmax(0, 1fr); }
}

/* Chrome separates header and footer from the page with a tone step, not a
   hairline; footer links get comfortable tap targets. */
.site-header { border-bottom: 0; background: #F4F6F4; }
.site-footer { border-top: 0; background: #F4F6F4; }
.footer-link { display: inline-block; padding: 13px 0; }

/* Pricing: the recommendation chip reads after the plan title, never as an
   eyebrow above it; the plan's running text keeps the 16px body step. */
.plans-3 .plan { display: flex; flex-direction: column; }
.plan > * { order: 5; }
.plan-title { order: 1; }
.plan-badge { order: 2; margin: 2px 0 0; width: fit-content; }
.plan-body p { font-size: 16px; }
.table { font-size: 15px; }
.row-source { font-size: 13px; }
`;

export function PageCss() {
  return <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />;
}
