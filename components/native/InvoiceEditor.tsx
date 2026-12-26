'use client';
import {InvoiceLibrary,type Limits} from "./InvoiceLibrary";
import {useEffect,useRef,useState} from 'react';
import {computeInvoice} from '@/lib/invoice/compute';
import {buildUbl,buildCii} from '@/lib/invoice/xml';
import {buildZugferd} from '@/lib/invoice/zugferd';
import {track as trackEvent} from '@/lib/shipsite-events';
import {OfferCard} from '../Paywall';
import {invoiceWords as w} from '@/lib/ui-strings';
const empty={seller:'',street:'',postcode:'',city:'',buyer:'',buyerStreet:'',buyerPostcode:'',buyerCity:'',reference:'',number:'',date:'',description:'',quantity:'1',price:'',vat:'19',payment:''};
type Key=keyof typeof empty;
const groups:Key[][]=[['seller','street','postcode','city'],['buyer','buyerStreet','buyerPostcode','buyerCity','reference'],['description','quantity','price','vat'],['number','date','payment']];
const example={seller:'Studio Nord',street:'Hafenstraße 12',postcode:'20457',city:'Hamburg',buyer:'Atelier West',buyerStreet:'Marktstraße 4',buyerPostcode:'50667',buyerCity:'Köln',number:'RE-2026-012',date:'2026-12-10',reference:'AP-WEST',description:'Design consultation',quantity:'6',price:'100',vat:'19',payment:'Payable within 14 days'};
function calculate(v:typeof empty){return computeInvoice({sellerName:v.seller,sellerVatId:'',sellerAddress:{street:v.street,postcode:v.postcode,city:v.city},buyerName:v.buyer,buyerAddress:{street:v.buyerStreet,postcode:v.buyerPostcode,city:v.buyerCity},invoiceNumber:v.number,invoiceDate:v.date,leitwegId:v.reference,kleinunternehmer:false,vatRate:Number(v.vat),item:{description:v.description,quantity:Number(v.quantity),unitPrice:Number(v.price)},paymentTerms:v.payment});}
const sampleInvoice=calculate(example);
function ReuseOffer(){
  const [selected,select]=useState(false);
  if(!selected) return <button type="button" className="text-control" onClick={()=>select(true)}>{w.reuse.select}</button>;
  return <OfferCard moment="export" variant="example"
    experiment={{id:'exp_reuse_1213',variant:'example'}}
    title={w.reuse.title} bullets={w.reuse.fields} workaround={w.reuse.free}
    offer={{id:'regular-intro',tierId:'regular',button:w.reuse.button,terms:w.reuse.terms,
      href:'/api/pay/checkout?plan=regular&offer=regular-intro'}}/>;
}
export function InvoiceEditor(){const [v,set]=useState({...empty,date:new Date().toISOString().slice(0,10)}),[step,go]=useState(0),[ready,show]=useState(false);
const [account,grant]=useState<{storageKey:string,limits:Limits}|null>(null),[selling,allow]=useState(false);
useEffect(()=>{
 const ac=new AbortController();
 const get=(path:string)=>fetch('/api/pay/'+path,{signal:ac.signal,cache:'no-store'}).then(async r=>r.ok?{...await r.json(),storageKey:r.headers.get('X-Invoice-Library')}:null);
 get('plan').then(p=>{if(p?.paid&&p.storageKey)grant(p)}).catch(()=>{});
 get('status').then(p=>allow(!!p?.ready&&p.keysBound&&['test','live'].includes(p.mode))).catch(()=>{});
 return ()=>ac.abort();
},[]);
const [draft,saveDraft]=useState<{values:typeof empty,step:number}|null>(null);
const [failed,fail]=useState(false);
function edit(i:number){go(i);show(false);setExported(false);fail(false)}
function load(){saveDraft({values:v,step});set(example);go(3);show(true)}
function restore(){if(draft){set(draft.values);edit(draft.step);saveDraft(null)}}
const [exported,setExported]=useState(false);
const invoice=calculate(v);
const started=useRef(false),completed=useRef(false);function startTool(){if(draft||started.current)return;started.current=true;trackEvent('task_start',{tool:'create-invoice'})}
function review(){startTool();show(true);if(draft||completed.current)return;completed.current=true;trackEvent('task_complete',{tool:'create-invoice'})}
function download(i:number){fail(false);try{const blob=i===2?new Blob([new Uint8Array(buildZugferd(invoice)).buffer],{type:'application/pdf'}):new Blob([i===0?buildUbl(invoice):buildCii(invoice)],{type:'application/xml'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=v.number+'-'+['UBL.xml','CII.xml','ZUGFeRD.pdf'][i];a.click();setExported(true);setTimeout(()=>URL.revokeObjectURL(url),30000);if(!draft)trackEvent('export',{tool:'create-invoice'})}catch{fail(true)}}
const missing=groups[step].find(k=>!['reference','payment'].includes(k)&&!v[k].trim());
return <section id="invoice-editor" className="invoice-editor" aria-label={w.editor} data-product-demo={draft?"public-sample":undefined} data-tool="create-invoice" data-capability="e-rechnung-generator" data-operation="generate" data-state={ready?'success':'idle'}>{draft&&<div className="sample-note" data-shipsite-sample><strong>{w.sample}</strong><button type="button" className="text-control" onClick={restore}>{w.restore}</button></div>}<ol className="invoice-steps">{w.steps.map((name,i)=><li key={name} aria-current={step===i?'step':undefined}>{i<step||ready?<button type="button" className="text-control" onClick={()=>edit(i)}>{name}</button>:name}</li>)}</ol>{!ready?<><form onSubmit={e=>{e.preventDefault();if(missing){e.currentTarget.querySelector<HTMLInputElement>(`[data-tool-input="${missing}"]`)?.focus();return}if(step===3)review();else go(step+1)}}><h2>{w.steps[step]}</h2><div className="invoice-fields">{groups[step].map(k=><label key={k}>{w.fields[k]}<input data-tool-input={k} value={v[k]} required={!['reference','payment'].includes(k)} type={['quantity','price','vat'].includes(k)?'number':k==='date'?'date':'text'} min={k==='quantity'?0.001:k==='price'||k==='vat'?0:undefined} max={k==='vat'?100:undefined} step="any" onChange={e=>{if(!draft&&completed.current){started.current=false;completed.current=false}startTool();set({...v,[k]:e.target.value})}}/></label>)}</div><div className="invoice-actions"><button type="submit" data-tool-run>{missing?w.wait[step]:w.next[step]}</button></div></form>{!draft&&<div className="sample-note" data-product-demo="public-sample"><button type="button" data-demo-sample data-shipsite-sample className="text-control" onClick={load}>{w.example}</button><output data-demo-result>
  {w.net} €{sampleInvoice.lineNet.toFixed(2)} + {w.tax} €{sampleInvoice.vatAmount.toFixed(2)} = <strong>{w.total} €{sampleInvoice.grandTotal.toFixed(2)}</strong>
</output></div>}</>:<div className="invoice-result" data-shipsite-sample={draft?true:undefined} data-tool-output aria-live="polite"><h2>{w.files}</h2><p>{v.number}: {v.seller} — {v.buyer}</p><p>{v.quantity} × €{Number(v.price).toFixed(2)}: {v.description}</p><p>{w.net} €{invoice.lineNet.toFixed(2)} + {w.tax} €{invoice.vatAmount.toFixed(2)}</p><output data-demo-result={draft?true:undefined} className="amount-due"><strong>{w.total} €{invoice.grandTotal.toFixed(2)}</strong></output><div className="invoice-actions">{w.downloads.map((label,i)=><button key={label} onClick={()=>download(i)}>{label}</button>)}</div>{failed&&<p role="alert">{w.retry}</p>}{exported&&!draft&&<div className="sample-note"><a href="/contact/">{w.feedback}</a><button className="text-control" onClick={()=>{set({...empty,date:new Date().toISOString().slice(0,10)});edit(0);started.current=completed.current=false}}>{w.startAgain}</button></div>}{exported && !draft && selling && !account && <ReuseOffer/>}</div>}{account&&<div hidden={!!draft} data-shipsite-plan><InvoiceLibrary {...account} values={v} xml={ready&&!draft?buildUbl(invoice):null} apply={entry=>{set({...v,...entry});edit(0)}}/></div>}</section>}
