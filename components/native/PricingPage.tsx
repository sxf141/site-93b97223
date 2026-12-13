import type {NativeRouteProps} from './registry';
import {Frame} from './Frame';
import {Section} from '../Layout';
import {InvoiceEditor} from './InvoiceEditor';
import {SectionBlock,FaqBlock,Rich} from '../site/PageBits';
const tiers = ['regular','regular-year','batch','batch-year'];
export default function PricingPage({content}:NativeRouteProps){return <Frame className="[&>:is(header,.section,#plans)_div:has(>p)]:max-w-lg"><header><h1>{content.h1}</h1><Rich text={content.heroText}/><p>Last updated: <time dateTime="2026-12-11" itemProp="dateModified">December 11, 2026</time></p></header>{content.sections.map(s=>s.id === "plans" && s.items ? <Section key={s.id} id={s.id} title={s.title}>
  {s.body}
  <p><a data-shipsite-billing-portal="true" href="/api/pay/portal">Manage or cancel your plan</a></p>
  <dl>{s.items.map((item,index)=><div key={item.title}><dt><strong>{item.title}</strong></dt><dd><Rich text={item.body}/>
    <a href={`/api/pay/checkout?plan=${tiers[index]}`} data-shipsite-checkout="true" data-product={tiers[index]}>{index===0?'Get Repeat — $4.50 first month, then $9/month':`Get ${item.title}`}</a></dd></div>)}</dl>
</Section> : <SectionBlock key={s.id} s={s}/>)}<InvoiceEditor/><FaqBlock faq={content.faq}/></Frame>}
