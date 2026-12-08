// Prüfen page: upload-first, one narrow column for the validator, then the
// three steps, the limits and the FAQ in the approved order.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageView } from "@/components/site/PageView";
import { SectionBlock, FaqBlock, PageCss, inlineCopy } from "@/components/site/PageBits";
import { LastUpdated } from "@/components/site/PageBits";
import { ValidatorTool } from "@/components/tools/ValidatorTool";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function ERechnungPruefenPage({ route, content, config }: NativeRouteProps) {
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
        <div className="container page-head">
          <h1>{content.h1}</h1>
          <p className="lede">{inlineCopy(content.heroText, "lede")}</p>
        </div>
        <div id="datei-pruefen" className="container tool-solo stack-lg">
          <ValidatorTool t={t} />
          {content.ctas && content.ctas.length > 0 && (
            <p className="cluster">
              {content.ctas.map((c) => (
                <a className="quiet-link" href={c.href} key={c.href}>
                  {c.label}
                </a>
              ))}
            </p>
          )}
        </div>
        {(content.sections ?? []).map((s) => (
          <SectionBlock key={s.id} s={s} />
        ))}
        <FaqBlock faq={content.faq} label={t.faqTitle} />
        <LastUpdated iso={route.lastModified} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
