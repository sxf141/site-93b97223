import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function ERechnungPruefenPage({content}: NativeRouteProps){

return <Frame><article><header><h1>{content.h1}</h1><Rich text={content.heroText}/>
<p>Last updated: <time dateTime="2026-12-11" itemProp="dateModified">December 11, 2026</time></p></header>
{content.sections.map(s => s.id === "delivery-status" ? (
  <section key={s.id} id={s.id} className="section" lang="de">
    <div className="section-head"><h2>{s.title}</h2></div>
    <Rich text={s.body} className="prose" />
    <div className="cards-grid">
      {s.items?.map(item => (
        <article className="card" key={item.title}>
          <h3 className="card-title">{item.title}</h3>
          <Rich text={item.body} className="card-body" />
        </article>
      ))}
    </div>
    {s.steps?.map(step => (
      <div key={step.title} className="prose">
        <h3>{step.title}</h3>
        <Rich text={step.body} />
      </div>
    ))}
  </section>
) : <SectionBlock key={s.id} s={s}/>)}
<FaqBlock faq={content.faq}/></article></Frame>;}
