// Impressum: the provider details read as a letterhead card, the remaining
// sections follow in approved order.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageView } from "@/components/site/PageView";
import { LegalSections, PageCss, inlineCopy } from "@/components/site/PageBits";
import { LastUpdated } from "@/components/site/PageBits";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function ImpressumPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const [first, ...rest] = content.sections ?? [];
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
          {first && (
            <div className="impressum-card">
              <div className="section-head">
                <h2>{first.title}</h2>
              </div>
              <LegalSections sections={[first]} />
            </div>
          )}
          <LegalSections sections={rest} />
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
        <LastUpdated />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
