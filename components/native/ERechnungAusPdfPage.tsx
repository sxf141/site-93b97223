// PDF-Import page: consent-first tool in one narrow column; the Pro call to
// action links to the pricing page (sales are paused — no checkout link), the
// manual path stays a quiet link. Sections and FAQ follow in approved order.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageView } from "@/components/site/PageView";
import { SectionBlock, FaqBlock, PageCss, inlineCopy } from "@/components/site/PageBits";
import { PdfImportTool } from "@/components/tools/PdfImportTool";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function ERechnungAusPdfPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const [ctaPro, ctaManual] = content.ctas ?? [];
  return (
    <>
      <a className="skip-link" href="#main">
        {t.skipToContent}
      </a>
      <SiteHeader config={config} />
      <main id="main">
        <PageView />
        <PageCss />
        <div className="container page-head">
          <h1>{content.h1}</h1>
          <p className="lede">{inlineCopy(content.heroText, "lede")}</p>
        </div>
        <div id="pdf-import" className="container tool-solo stack-lg">
          <PdfImportTool t={t} scanEnabled={config.publicSalesAllowed} />
          {(ctaPro || ctaManual) && (
            <p className="cluster">
              {ctaPro &&
                (config.publicSalesAllowed ? (
                  // Sales open: the entry offer leads, its checkout button is
                  // the one large filled primary action, full width.
                  <span className="offer-block">
                    <span className="offer-headline">{t.payOfferHeadline}</span>
                    <a
                      className="btn btn-primary btn-block"
                      href="/api/pay/checkout?plan=pro"
                      data-product="pro"
                      data-shipsite-cta
                      data-shipsite-moment="page"
                      data-shipsite-offer="pro"
                    >
                      {ctaPro.label}
                    </a>
                    <span className="offer-terms">{t.payCancelAnytime}</span>
                  </span>
                ) : (
                  <a className="btn btn-outline" href={ctaPro.href}>
                    {ctaPro.label}
                  </a>
                ))}
              {ctaManual && (
                <a className="quiet-link" href={ctaManual.href}>
                  {ctaManual.label}
                </a>
              )}
            </p>
          )}
        </div>
        {(content.sections ?? []).map((s) => (
          <SectionBlock key={s.id} s={s} />
        ))}
        <FaqBlock faq={content.faq} label={t.faqTitle} />
        <div className="container"><a className="quiet-link" href="#pdf-import">Rechnungs-PDF importieren ↑</a></div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
