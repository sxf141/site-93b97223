// Refund policy: the legal reading page for the paid tier — sections in the
// approved order, then the quiet ways back to the product and to support.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageView } from "@/components/site/PageView";
import { LegalSections, PageCss, inlineCopy } from "@/components/site/PageBits";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function RefundPolicyPage({ route, content, config }: NativeRouteProps) {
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
        <article>
        <div className="container page-head">
          <h1>{content.h1}</h1>
          <p className="lede">{inlineCopy(content.heroText, "lede")}</p>
        </div>
        <div className="container reading-col stack-lg">
          <LegalSections sections={content.sections} />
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
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
