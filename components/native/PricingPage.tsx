import type {NativeRouteProps} from './registry';
import {Frame} from './Frame';
import {InvoiceEditor} from './InvoiceEditor';
import {SectionBlock,FaqBlock,Rich} from '../site/PageBits';
export default function PricingPage({content}:NativeRouteProps){return <Frame><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>{content.sections.map(s=><SectionBlock key={s.id} s={s}/>)}<InvoiceEditor/><FaqBlock faq={content.faq}/></Frame>}
