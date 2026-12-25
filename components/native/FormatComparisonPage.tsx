import type { NativeRouteProps } from "./registry";
import { Rich, SectionBlock } from "../site/PageBits";
import { Frame } from "./Frame";

export default function FormatComparisonPage({ content }: NativeRouteProps) {
  return (
    <Frame>
      <article>
        <header>
          <h1>{content.h1}</h1>
          <Rich text={content.heroText} />
          <p>Last updated: <time dateTime="2026-12-25" itemProp="dateModified">December 25, 2026</time></p>
        </header>
        {content.sections.map(section => <SectionBlock key={section.id} s={section} />)}
        {content.ctas?.map(cta => (
          <a className="ss-primary" key={cta.href} href={cta.href}>{cta.label}</a>
        ))}
      </article>
    </Frame>
  );
}
