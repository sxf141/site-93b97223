import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function TermsPage({content}: NativeRouteProps){
function section(id:string){const s=content.sections.find(item=>item.id===id);return s ? <SectionBlock s={s}/> : null;}
return <Frame><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>
{section("acceptable-use")}
{section("warranty-boundary")}
{section("liability")}
{section("termination")}
{section("non-affiliation")}
{section("terms")}
{section("your-content")}
{section("intellectual-property")}
{section("changes-to-these-terms")}
<FaqBlock faq={content.faq}/></Frame>;}
