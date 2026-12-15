import type {NativeRouteProps} from './registry';
import {VisiblePrice} from './VisiblePrice';
import {Frame} from './Frame';
import {Section, Plans, PlanCard} from '../Layout';
import {InvoiceEditor} from './InvoiceEditor';
import {SectionBlock,FaqBlock,Rich} from '../site/PageBits';

const tiers = ['regular','regular-year','batch','batch-year'];
function pricingMarks(tier: string) {
  return {
    'data-shipsite-moment': 'page',
    'data-shipsite-offer': tier,
    'data-shipsite-variant': 'exp_pricing_marks_1215',
    'data-product': tier,
  };
}
const prices = ['$4.50', '$7.50', '$15', '$12.50'];
const features = [
  ['Bill regular customers without retyping their details.', '1 invoice per run', '50 customer profiles', '100 saved items', '10 saved templates'],
  ['Prepare several invoices at once instead of one by one.', '25 invoices per run', '200 customer profiles', '500 saved items', '30 saved templates'],
].map(([benefit, ...limits]) => [<strong key="benefit">{benefit}</strong>, ...limits.map(limit => <small key={limit}>{limit}</small>)]);

export default function PricingPage({content}:NativeRouteProps){
  return <Frame>
    <header><h1 className="text-display">{content.h1}</h1><Rich text={content.heroText}/><p>Last updated: <time dateTime="2026-12-11" itemProp="dateModified">December 11, 2026</time></p></header>
    {content.sections.map(s=>s.id === 'plans' && s.items ? <Section key={s.id} id={s.id} title={s.title}>
      {s.body}
      <Plans periods={{month:'Monthly',year:'Yearly'}}>
        <PlanCard name="Free" price="$0" features={['1 invoice per run', 'No saved details']} action={<a href="/">Use the free generator</a>}/>
        {s.items.map((item,index)=> <PlanCard key={item.title} name={item.title} price={<VisiblePrice marks={pricingMarks(tiers[index])} price={prices[index]}/>}
          period={index===0?'first month':'/mo'} billing={index%2?'year':'month'} featured={index<2}
          terms={item.body} features={features[Math.floor(index/2)]}
          action={<a href={`/api/pay/checkout?plan=${tiers[index]}`} data-shipsite-checkout="true" data-shipsite-cta="true" {...pricingMarks(tiers[index])}>{index===0?'Get Repeat — $4.50 first month, then $9/month':`Get ${item.title}`}</a>}/>)}
      </Plans>
      <p><a data-shipsite-billing-portal="true" href="/api/pay/portal">Manage or cancel your plan</a></p>
    </Section> : <SectionBlock key={s.id} s={s}/>)}
    <FaqBlock faq={content.faq}/><InvoiceEditor/>
  </Frame>;
}
