import {InvoiceEditor} from "./InvoiceEditor";
import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich, LastUpdated } from "../site/PageBits";
import { Frame } from "./Frame";
const media: Record<string,string> = {tool:"/images/home-how-paperwork.png", example:"/images/home-desk-invoice.png", verification:"/images/home-form-handwriting.png", scope:"/images/home-limitations-archive.png"};
export default function HomePage({content}: NativeRouteProps){

return <Frame><header><h1 className="text-display">{content.h1}</h1></header>
<InvoiceEditor/><div> 
<div className="prose"><Rich text={content.heroText}/></div>
{content.sections.map(s => s.id === 'buyer-format-decision' && s.body ? (
  <section className="section prose" key={s.id} id={s.id}>
    <h2>{s.title}</h2>
    <div className="ss-scroll"><table><tbody>
      {s.body.split(/ (?=“)/).map(line => {
        const split = line.indexOf('”') + 1;
        return <tr key={line}><th scope="row">{line.slice(0,split)}</th><td>{line.slice(split)}</td></tr>;
      })}
    </tbody></table></div>
  </section>
) : <SectionBlock key={s.id} s={s} media={media[s.id]} disclosure={["tool", "example", "verification"].includes(s.id)}/>)}
<FaqBlock faq={content.faq}/><section className="section prose"><h2>Ready to create your invoice?</h2><a href="#invoice-editor">Add the seller’s legal name and street address to start your e-invoice</a></section></div><LastUpdated iso="2026-12-10"/></Frame>;}
