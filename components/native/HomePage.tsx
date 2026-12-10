import {InvoiceEditor} from "./InvoiceEditor";
import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function HomePage({content}: NativeRouteProps){
function section(id:string){const s=content.sections.find(item=>item.id===id);return s ? <SectionBlock s={s}/> : null;}
return <Frame><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>
<InvoiceEditor/>
{section("tool")}
{section("example")}
{section("formats")}
{section("verification")}
{section("scope")}
{section("repeat")}
{section("create")}
<FaqBlock faq={content.faq}/></Frame>;}
