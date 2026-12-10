import { ContactForm } from "./ContactForm";
import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function ContactPage({content}: NativeRouteProps){
function section(id:string){const s=content.sections.find(item=>item.id===id);return s ? <SectionBlock s={s}/> : null;}
return <Frame><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>
<ContactForm/>
{section("message")}
{section("scope")}
<FaqBlock faq={content.faq}/></Frame>;}
