import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function PrivacyPage({content}: NativeRouteProps){
function section(id:string){const s=content.sections.find(item=>item.id===id);return s ? <SectionBlock s={s}/> : null;}
return <Frame><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>
{section("data-categories")}
{section("processors")}
{section("retention")}
{section("rights-contact")}
{section("non-affiliation")}
{section("your-files")}
<FaqBlock faq={content.faq}/></Frame>;}
