// Pricing: the plans side by side with the contract's facts (Pro monthly is
// the contract's most_popular). One card per contract plan: both billing
// periods stand on the one Pro card, so the contract's yearly price sits
// directly beside the monthly plan. The intro month is the headline figure on
// the Pro card with the regular price beside it. Public sales are paused, so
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
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import type { PageCta } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

// The figures mirror the approved pricing contract exactly: Free $0; Pro
// $9/Monat with the first month at $1 for new customers; Pro yearly $90/Jahr
// billed yearly ≈ $7.50/Monat, ~17% below monthly. Keyed by the contract's
// plan names; both billing periods render on the one Pro card.
type PriceLine = { big: string; was?: string; unit: string; note?: string };
const PLAN_PRICES: Record<string, { primary: PriceLine; annual?: PriceLine }> = {
  Free: {
    primary: { big: "$0", unit: "dauerhaft", note: "Ohne Konto und ohne Zeitlimit nutzbar." },
  },
  Pro: {
    primary: {
      big: "$1",
      was: "$9",
      unit: "erster Monat für Neukunden, danach $9/Monat",
      note: "Meistgewählt: Neukunden zahlen $1 statt $9.",
    },
    annual: {
      big: "$7.50",
      unit: "pro Monat, rund 17% gespart",
      note: "Pro-Jahresabo: $90 pro Jahr, jährlich abgerechnet (billed yearly).",
    },
  },
};

function PlansBlock({
  items,
  ctaFree,
  pausedNote,
  salesOn,
  t,
}: {
  items: NonNullable<PageSection["items"]>;
  ctaFree?: PageCta;
  pausedNote: string;
  salesOn: boolean;
  t: UiStrings;
}) {
  return (
    <>
      <div className={"plans-grid" + (items.length > 2 ? " plans-3" : "")}>
        {items.map((p, i) => {
          const price = PLAN_PRICES[p.title.trim()];
          // The contract's yearly plan is its own plan ("Pro", billed yearly):
          // it gets its own card, titled by the contract name, with only the
          // yearly price on it.
          const annualOnly = !!price?.annual && i > 1;
          return (
            <article
              className={"plan-card" + (i === 1 ? " plan-featured" : "")}
              key={i}
              data-plan={p.title.trim().toLowerCase()}
              data-plan-id={annualOnly ? "pro-annual" : p.title.trim().toLowerCase()}
              data-billing-period={annualOnly ? "year" : price?.primary.unit === "dauerhaft" ? "none" : "month"}
              data-price-usd={annualOnly ? "90" : p.title.trim().toLowerCase() === "pro" ? "9" : "0"}
              data-annual-of={annualOnly ? "pro" : undefined}
            >
              <h3 className="plan-name">
                {p.title}
                {annualOnly && <span className="plan-tag">jährlich · billed yearly</span>}
              </h3>
              {!annualOnly && (
              <p className="plan-price-line">
                <span className="price-big">{price?.primary.big ?? ""}</span>
                {price?.primary.was && <span className="price-was">{price.primary.was}</span>}
                <span className="price-unit">{price?.primary.unit ?? ""}</span>
              </p>
              )}
              {annualOnly && price?.annual && (
                <p className="plan-price-line price-annual">
                  <span className="price-big price-big-annual">{price.annual.big}</span>
                  <span className="price-unit">{price.annual.unit}</span>
                </p>
              )}
              {!annualOnly && price?.primary.note && <p className="price-note">{price.primary.note}</p>}
              {annualOnly && price?.annual?.note && <p className="price-note">{price.annual.note}</p>}
              <Rich text={p.body} className="plan-body" />
              {i === 0 && ctaFree && (
                <a className="btn btn-primary btn-block" href={ctaFree.href}>
                  {ctaFree.label}
                </a>
              )}
              {!salesOn && i === 0 && (
                <p className="price-note">Bestätigte Ergebnisse vom 3. bis 9. Dezember 2026: 0.</p>
              )}
              {!salesOn && i > 0 && (
                <p className="price-note">Derzeit nicht buchbar. Es entsteht kein Abo, das Sie kündigen müssten, und keine Zahlung, die zu erstatten wäre.</p>
              )}
              {i > 0 && salesOn && (
                // Sales open: one checkout call per paid card, leading with
                // the entry offer, cancel line under it.
                <span className="offer-block">
                  <a
                    className="btn btn-primary btn-block"
                    href="/api/pay/checkout?plan=pro"
                    data-product="pro"
                    data-shipsite-cta
                    data-shipsite-moment="page"
                    data-shipsite-offer={annualOnly ? "pro-annual" : "pro"}
                  >
                    {annualOnly ? t.payProAnnualCta : t.payProCta}
                  </a>
                  <span className="offer-terms">{t.payCancelAnytime}</span>
                </span>
              )}
            </article>
          );
        })}
      </div>
      {!salesOn && <p className="plans-note">{inlineCopy(pausedNote, "plans-note")}</p>}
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
                  salesOn={config.publicSalesAllowed === true}
                  t={t}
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
