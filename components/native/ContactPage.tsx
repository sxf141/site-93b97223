// Contact: the form is the page. One narrow column — the form card, then the
// topics as cards and the "not helped" note, in the approved order.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageView } from "@/components/site/PageView";
import { SectionBlock, PageCss, inlineCopy } from "@/components/site/PageBits";
import { LastUpdated } from "@/components/site/PageBits";
import { ContactFormTool } from "@/components/tools/ContactFormTool";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function ContactPage({ route, content, config }: NativeRouteProps) {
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
        <div className="container tool-solo stack-lg">
          <ContactFormTool t={t} />
          {(content.sections ?? []).map((s) => (
            <SectionBlock key={s.id} s={s} />
          ))}
        </div>
        <LastUpdated />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
