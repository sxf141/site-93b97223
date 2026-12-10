import type {NativeRouteProps} from './registry';
import {Section} from '../Layout';
import {Frame} from './Frame';
import {InvoiceEditor} from './InvoiceEditor';
import {SectionBlock,FaqBlock,Rich} from '../site/PageBits';
export default function PricingPage({content}:NativeRouteProps){return <Frame><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>{content.sections.map(s=>s.id === "plans" && s.items ? <Section key={s.id} id={s.id} title={s.title}><dl>{s.items.map(item=><div key={item.title}><dt><strong>{item.title}</strong></dt><dd><Rich text={item.body}/></dd></div>)}</dl></Section> : <SectionBlock key={s.id} s={s}/>)}<InvoiceEditor/><FaqBlock faq={content.faq}/></Frame>}
