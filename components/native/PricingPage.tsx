// Pricing: the plans side by side with the contract's facts (Pro monthly is
// the contract's most_popular; the intro month is the headline figure on the
// monthly card with the regular price beside it). Public sales are paused, so
// there are no checkout links and no buy buttons: the paused note stands once
// beside the plans. Comparison table and FAQ follow in the approved order.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageView } from "@/components/site/PageView";
import {
  Rich,
  inlineCopy,
  SectionBlock,
  FaqBlock,
  PageCss,
  type PageSection,
} from "@/components/site/PageBits";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageCta } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

// The figures mirror the approved copy exactly: Free $0; Pro $9/Monat with the
// first month at $1 for new customers; yearly $90/Year ≈ $7.50/Monat, ~17%
// below monthly. Sales are paused, so nothing here is struck through.
const PLAN_PRICES: { big: string; unit: string; note: string; alt?: string }[] = [
  { big: "$0", unit: "dauerhaft", note: "Ohne Konto und ohne Zeitlimit nutzbar." },
  {
    big: "$1",
    unit: "erster Monat, danach $9/Monat",
    note: "Meistgewählt: für Neukunden; danach monatlich kündbar.",
    alt: "Jährlich zahlen: $90 pro Jahr, jährlich abgerechnet — entspricht $7.50 pro Monat (rund 17% günstiger).",
  },
  {
    big: "$90",
    unit: "pro Jahr, jährlich abgerechnet",
    note: "Entspricht $7.50 pro Monat — rund 17% günstiger als monatlich.",
    alt: "Alternativ monatlich: $9 pro Monat — erster Monat $1 für Neukunden.",
  },
];

function PlansBlock({
  items,
  ctaFree,
  pausedNote,
}: {
  items: NonNullable<PageSection["items"]>;
  ctaFree?: PageCta;
  pausedNote: string;
}) {
  return (
    <>
      <div className="plans-grid plans-3">
        {items.map((p, i) => (
          <article className={"plan-card" + (i === 1 ? " plan-featured" : "")} key={p.title}>
            <h3 className="plan-name">{p.title}</h3>
            <p className="plan-price-line">
              <span className="price-big">{PLAN_PRICES[i]?.big ?? ""}</span>
              <span className="price-unit">{PLAN_PRICES[i]?.unit ?? ""}</span>
            </p>
            {PLAN_PRICES[i]?.note && <p className="price-note">{PLAN_PRICES[i].note}</p>}
            {PLAN_PRICES[i]?.alt && <p className="price-note">{PLAN_PRICES[i].alt}</p>}
            <Rich text={p.body} className="plan-body" />
            {i === 0 && ctaFree && (
              <a className="btn btn-primary btn-block" href={ctaFree.href}>
                {ctaFree.label}
              </a>
            )}
          </article>
        ))}
      </div>
      <p className="plans-note">{inlineCopy(pausedNote, "plans-note")}</p>
    </>
  );
}

export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const ctaFree = content.ctas?.[0];
  return (
    <>
      <a className="skip-link" href="#main">
        {t.skipToContent}
      </a>
      <SiteHeader config={config} />
      <main id="main">
        <PageView />
        <PageCss />
        <div className="container hero">
          <h1>{content.h1}</h1>
          <p className="lede">{inlineCopy(content.heroText, "lede")}</p>
          {ctaFree && (
            <p className="cluster">
              <a className="btn btn-primary" href={ctaFree.href}>
                {ctaFree.label}
              </a>
            </p>
          )}
        </div>
        <div className="container stack-lg">
          {(content.sections ?? []).map((s) =>
            s.id === "plans" && s.items ? (
              <section className="section" key={s.id} id={s.id}>
                <div className="section-head">
                  <h2>{s.title}</h2>
                </div>
                <PlansBlock
                  items={s.items}
                  ctaFree={ctaFree}
                  pausedNote={t.salesPaused}
                />
              </section>
            ) : (
              <SectionBlock key={s.id} s={s} />
            ),
          )}
          <FaqBlock faq={content.faq} />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
