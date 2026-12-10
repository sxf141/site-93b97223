import type {PageCta,PageSection} from "@/lib/content";
import {inlineCopy} from "../site/copy";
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


}: {
  items: NonNullable<PageSection["items"]>;
  ctaFree?: PageCta;
  pausedNote: string;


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
              {i === 0 && (
                <p className="price-note">Bestätigte Ergebnisse vom 3. bis 9. Dezember 2026: 0.</p>
              )}
              {i > 0 && (
                <p className="price-note">Derzeit nicht buchbar. Es entsteht kein Abo, das Sie kündigen müssten, und keine Zahlung, die zu erstatten wäre.</p>
              )}
            </article>
          );
        })}
      </div>
      {<p className="plans-note">{inlineCopy(pausedNote, "plans-note")}</p>}
    </>
  );
}


const plans=[{"title": "Free", "body": "Free: $0, dauerhaft. XRechnung (UBL und CII) und ZUGFeRD PDF/A-3 werden direkt im Browser erzeugt — ohne Anmeldung, ohne Tageslimit. Alles bleibt auf Ihrem Gerät."}, {"title": "Pro", "body": "Pro: $9 pro Monat, monatlich abrechnet — oder $90 pro Jahr (jährlich abgerechnet) als Alternative direkt daneben. Für Neukunden kostet der erste Monat $1 statt $9. 20 Cloud-Konvertierungen pro Monat: PDF hochladen, erkannte Felder prüfen, fertige E-Rechnung herunterladen."}, {"title": "Pro", "body": "Pro: $90 pro Jahr, jährlich abgerechnet. Derselbe Umfang wie das Monatsabo, inklusive 20 Cloud-Konvertierungen pro Monat."}];
import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function PricingPage({content}: NativeRouteProps){
function section(id:string){const s=content.sections.find(item=>item.id===id);return s ? <SectionBlock s={s}/> : null;}
return <Frame><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header><PlansBlock items={plans} ctaFree={content.ctas?.[0]} pausedNote=""/>
{section("plans")}
{section("comparison")}
{section("faq")}
{section("trust")}
<FaqBlock faq={content.faq}/></Frame>;}
