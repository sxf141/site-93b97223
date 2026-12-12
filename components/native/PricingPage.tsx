import type {NativeRouteProps} from './registry';
import {Frame} from './Frame';
import {InvoiceEditor} from './InvoiceEditor';
import {SectionBlock,FaqBlock,Rich} from '../site/PageBits';
export default function PricingPage({content}:NativeRouteProps){return <Frame className="[&>header_div:has(>p)]:max-w-xl [&>.section_div:has(>p)]:max-w-xl"><header><h1>{content.h1}</h1><Rich text={content.heroText}/><p>Last updated: <time dateTime="2026-12-11" itemProp="dateModified">December 11, 2026</time></p></header>{content.sections.map(s=>s.id === "plans" && s.items ? <section key={s.id} id={s.id} className="section ss-full" aria-labelledby="plans-title"><h2 id="plans-title">{s.title}</h2><Rich text={s.body}/><dl>{s.items.map(item=><div key={item.title}><dt><strong>{item.title}</strong></dt><dd><Rich text={item.body}/></dd></div>)}</dl></section> : <SectionBlock key={s.id} s={s}/>)}<InvoiceEditor/><FaqBlock faq={content.faq}/></Frame>}
