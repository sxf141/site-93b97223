import {InvoiceEditor} from "./InvoiceEditor";
import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function HomePage({content}: NativeRouteProps){

return <Frame><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>
<InvoiceEditor/>
{content.sections.map(s=><SectionBlock key={s.id} s={s}/>)}
<FaqBlock faq={content.faq}/></Frame>;}
