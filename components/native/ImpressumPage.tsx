import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, LastUpdated, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function ImpressumPage({content}: NativeRouteProps){

return <Frame><article><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>
{content.sections.map(s=><SectionBlock key={s.id} s={s}/>)}
<FaqBlock faq={content.faq}/><LastUpdated iso="2026-12-10"/></article></Frame>;}
