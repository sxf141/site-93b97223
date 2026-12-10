// Home: the generator is the page. H1 + one lede sentence, then the tool with
// the seller profile, a quiet paper-form photo and the data trail beside it;
// the steps, the limits and the FAQ follow in the approved section order. On
// a phone the lede and the quiet links move below the tool so its first
// action sits in the upper half of the first screen.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageView } from "@/components/site/PageView";
import { SectionBlock, FaqBlock, PageCss, inlineCopy } from "@/components/site/PageBits";
import { LastUpdated } from "@/components/site/PageBits";
import { GeneratorTool } from "@/components/tools/GeneratorTool";
import { ProfileCard } from "@/components/tools/ProfileCard";
import { ValidatorTool } from "@/components/tools/ValidatorTool";
import { PdfImportTool } from "@/components/tools/PdfImportTool";
import { ContactFormTool } from "@/components/tools/ContactFormTool";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

const BT_ROWS: Array<[keyof UiStrings, string]> = [
  ["fldInvoiceNumber", "BT-1"],
  ["fldInvoiceDate", "BT-2"],
  ["fldSellerName", "BT-27"],
  ["fldSellerVatId", "BT-31"],
  ["fldBuyerName", "BT-44"],
  ["fldItemDescription", "BT-153"],
  ["fldItemQuantity", "BT-129"],
  ["fldItemUnitPrice", "BT-146"],
  ["fldVatRate", "BT-152"],
  ["fldKleinunternehmer", "BT-121"],
];

function FieldReference({ t }: { t: UiStrings }) {
  return (
    <details>
      <summary>{t.btMapCaption}</summary>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">{t.btTableField}</th>
                <th scope="col">{t.btTableBt}</th>
              </tr>
            </thead>
            <tbody>
              {BT_ROWS.map(([key, bt]) => (
                <tr key={bt}>
                  <th scope="row">{t[key]}</th>
                  <td>{bt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
    </details>
  );
}

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);

  return (
    <>
      <a className="skip-link" href="#main">
        {t.skipToContent}
      </a>
      <SiteHeader config={config} />
      <main id="main">
        <PageView />
        <PageCss />
        <div className="container hero hero-flow">
          <div className="hero-head">
            <h1>{content.h1}</h1>
            <p className="lede">{inlineCopy(content.heroText, "lede")}</p>
          </div>
          <div className="page-grid home-grid">
            <div className="main-col stack-lg">
              <GeneratorTool t={t} />
              <ProfileCard t={t} />
            </div>
            <aside className="aside stack">
              <figure className="media">
                <img
                  src="/images/home-desk-invoice.png"
                  alt={t.homePhotoAlt}
                  width={1200}
                  height={800}
                  loading="lazy"
                />
                <figcaption className="media-caption">{t.homePhotoCaption}</figcaption>
              </figure>
              <div className="card">
                <h2 className="card-title">{t.privacyTitle}</h2>
                <ul className="datenspur">
                  <li>{t.privacyLocal}</li>
                  <li>{t.privacyNoAccount}</li>
                  <li>{t.privacyOnlyImportShort}</li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
        <div className="container more-tools">
          <h2>{t.homeMoreTools}</h2>
          <p className="lede">{t.homeMoreToolsText}</p>
          <div>
            <ValidatorTool t={t} />
          </div>
          <div>
            <PdfImportTool t={t} scanEnabled={config.publicSalesAllowed} />
          </div>
          <div>
            <ContactFormTool t={t} />
          </div>
        </div>
        <div className="container">
          {(content.sections ?? []).map((s) => {
            if (s.id === "how-it-works") return (
              <details className="section" key={s.id} id={s.id}>
                <summary>{s.title}</summary>
                <ol className="plain-steps">
                  {s.steps?.map((step) => <li key={step.title}><strong>{step.title}</strong><p>{step.body}</p></li>)}
                </ol>
              </details>
            );
            if (s.id === "tool") return (
              <div key={s.id}>
                <SectionBlock s={{ ...s, id: "dateiformate" }} />
                <FieldReference t={t} />
              </div>
            );
            return <SectionBlock key={s.id} s={s} />;
          })}
          <FaqBlock faq={content.faq} label={t.faqTitle} />
        </div>
        <LastUpdated />
        <section className="container section" aria-label="Rechnung erstellen">
          <p>Füllen Sie das Formular aus und laden Sie die fertige Datei herunter.</p>
          <a className="btn btn-primary" href="#tool">E-Rechnung erzeugen</a>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
