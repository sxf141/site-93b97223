import {ShipsitePlanAction} from '../ShipsitePlanAction';
import type {NativeRouteProps} from './registry';
import {VisiblePrice} from './VisiblePrice';
import {Frame} from './Frame';
import {Plans, PlanCard} from '../Layout';
import {InvoiceEditor} from './InvoiceEditor';
import {SectionBlock,FaqBlock,Rich} from '../site/PageBits';

const tiers = ['regular','regular-year','batch','batch-year'];
function pricingMarks({moment, offer, variant}: {moment: string; offer: string; variant: string}) {
  return {
    'data-shipsite-moment': moment,
    'data-shipsite-offer': offer,
    'data-shipsite-variant': variant,
    'data-product': offer,
  };
}
const prices = ['$4.50', '$7.50', '$15', '$12.50'];
const features = [
  ['Bill regular customers without retyping their details.', '1 invoice per run', '50 customer profiles', '100 saved items', '10 saved templates'],
  ['Prepare several invoices at once instead of one by one.', '25 invoices per run', '200 customer profiles', '500 saved items', '30 saved templates'],
];

export default function PricingPage({content}:NativeRouteProps){
  return <Frame>
    <div className="ss-stack">
      <header className="ss-head"><h1>{content.h1}</h1><Rich text={content.heroText}/>
        <small><a href="/">Use the free generator</a> · $0 · 1 invoice per run · No saved details</small>
      </header>
      {content.sections.map(s=>s.id === 'plans' && s.items ? <div key={s.id} id={s.id} className="ss-stack">
        <div className="ss-repel"><h2>{s.title}</h2><small>{s.body}</small></div>
        <Plans periods={{month:'Monthly',year:'Yearly'}}>
          {s.items.map((item,index)=> {
            const [benefit,...limits] = features[Math.floor(index/2)];
            const price = prices[index];
            const tier = tiers[index];
            const attribution = {moment: 'page', offer: tier, variant: 'exp_price_ref_1218'};
            const marks = pricingMarks(attribution);
            const query = new URLSearchParams({plan: tier, ...attribution});
            const yearly = index % 2 === 1;
            const annualTotal = tier === 'regular-year' ? '$90' : '$150';
            return <PlanCard key={tier} name={item.title} featured={index<2} billing={yearly?'year':'month'}
              price={<VisiblePrice marks={marks} price={price}/>}
              period={yearly?'monthly average':index===0?'first month':'a month from the start'}
              terms={yearly ? `Billed ${annualTotal} yearly.` : index===0 ? 'New customers only, then $9 monthly.' : undefined}>
              <p>{benefit}</p>
              <ShipsitePlanAction><a className="ss-primary" href={`/api/pay/checkout?${query}`} data-shipsite-checkout="true" data-shipsite-cta="true" {...marks}>Get {item.title}</a></ShipsitePlanAction>
              <ul className="ss-plan-features">{limits.map(limit=><li key={limit}><small>{limit}</small></li>)}</ul>
              {yearly && <small>Includes the same features and limits as {index===1?'Repeat':'Batch'}.</small>}
            </PlanCard>;
          })}
        </Plans>
        <div className="ss-repel"><a data-shipsite-billing-portal="true" href="/api/pay/portal">Manage or cancel your plan</a>
          <small>Last updated: <time dateTime="2026-12-11" itemProp="dateModified">December 11, 2026</time></small></div>
      </div> : null)}
    {content.sections.filter(s=>s.id!=='plans').map(s=><SectionBlock key={s.id} s={s}/>)}
    <FaqBlock faq={content.faq}/>
    </div>
    <InvoiceEditor/>
  </Frame>;
}
