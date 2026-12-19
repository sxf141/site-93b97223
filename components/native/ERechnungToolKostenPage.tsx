import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function ERechnungToolKostenPage({content}: NativeRouteProps){

return <Frame><article><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>
{content.sections.map(s => s.id === "test" ? (
  <section key={s.id} id={s.id} className="section" lang="en">
    <div className="section-head"><h2>{s.title}</h2></div>
    <Rich text={s.body} className="prose" />
    {s.steps?.map(step => (
      <div key={step.title} className="prose">
        <h3>{step.title}</h3>
        <Rich text={step.body} />
      </div>
    ))}
  </section>
) : <SectionBlock key={s.id} s={s}/>)}
<FaqBlock faq={content.faq}/></article></Frame>;}
