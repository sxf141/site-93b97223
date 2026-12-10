import {InvoiceEditor} from "./InvoiceEditor";
import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
const media: Record<string,string> = {tool:"/images/home-how-paperwork.png", example:"/images/home-desk-invoice.png", verification:"/images/home-form-handwriting.png", scope:"/images/home-limitations-archive.png"};
export default function HomePage({content}: NativeRouteProps){

return <Frame><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>
<InvoiceEditor/>
{content.sections.map(s=><SectionBlock key={s.id} s={s} media={media[s.id || ""]}/>)}
<FaqBlock faq={content.faq}/><section className="section"><h2>Ready to create your invoice?</h2><a href="#invoice-editor">Open the invoice editor</a></section></Frame>;}
