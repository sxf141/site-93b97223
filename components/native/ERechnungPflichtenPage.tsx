import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function ERechnungPflichtenPage({content}: NativeRouteProps){

return <Frame><article><header><h1>{content.h1}</h1><Rich text={content.heroText}/><p>Last updated: <time dateTime="2026-12-14" itemProp="dateModified">December 14, 2026</time></p></header>
{content.sections.map(s=><SectionBlock key={s.id} s={s}/>)}
<FaqBlock faq={content.faq}/></article></Frame>;}
