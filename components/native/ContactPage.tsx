import { ContactForm } from "./ContactForm";
import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function ContactPage({content}: NativeRouteProps){

return <Frame><article><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>
<ContactForm/>
{content.sections.map(s=><SectionBlock key={s.id} s={s}/>)}
<FaqBlock faq={content.faq}/></article></Frame>;}
