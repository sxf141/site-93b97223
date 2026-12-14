'use client';
import {useRef,useState} from 'react';
import {computeInvoice} from '@/lib/invoice/compute';
import {buildUbl,buildCii} from '@/lib/invoice/xml';
import {buildZugferd} from '@/lib/invoice/zugferd';
import {SiteEvents} from '@/components/SiteEvents';
import {track as trackEvent} from '@/lib/shipsite-events';
import {OfferCard} from '../Paywall';
import {invoiceWords as w} from '@/lib/ui-strings';
const empty={seller:'',street:'',postcode:'',city:'',buyer:'',buyerStreet:'',buyerPostcode:'',buyerCity:'',reference:'',number:'',date:'',description:'',quantity:'1',price:'',vat:'19',payment:''};
type Key=keyof typeof empty;
const groups:Key[][]=[['seller','street','postcode','city'],['buyer','buyerStreet','buyerPostcode','buyerCity','reference'],['description','quantity','price','vat'],['number','date','payment']];
const example={seller:'Studio Nord',street:'Hafenstraße 12',postcode:'20457',city:'Hamburg',buyer:'Atelier West',buyerStreet:'Marktstraße 4',buyerPostcode:'50667',buyerCity:'Köln',number:'RE-2026-012',date:'2026-12-10',reference:'PO-014',description:'Design consultation',quantity:'6',price:'100',vat:'19',payment:'Payable within 14 days'};
// Keep this experiment off until the existing subscription callback, plan
// lookup and both reusable records pass the offline round trip.
const reuseVerified = false;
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
const [exported,setExported]=useState(false);
const invoice=computeInvoice({sellerName:v.seller,sellerVatId:'',sellerAddress:{street:v.street,postcode:v.postcode,city:v.city},buyerName:v.buyer,buyerAddress:{street:v.buyerStreet,postcode:v.buyerPostcode,city:v.buyerCity},invoiceNumber:v.number,invoiceDate:v.date,leitwegId:v.reference,kleinunternehmer:false,vatRate:Number(v.vat),item:{description:v.description,quantity:Number(v.quantity),unitPrice:Number(v.price)},paymentTerms:v.payment});
const started=useRef(false),completed=useRef(false);function startTool(){if(started.current)return;started.current=true;trackEvent('task_start',{tool:'create-invoice'})}
function review(){startTool();show(true);if(completed.current)return;completed.current=true;trackEvent('task_complete',{tool:'create-invoice'})}
function download(i:number){const blob=i===2?new Blob([new Uint8Array(buildZugferd(invoice)).buffer],{type:'application/pdf'}):new Blob([i===0?buildUbl(invoice):buildCii(invoice)],{type:'application/xml'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=v.number+'-'+['UBL.xml','CII.xml','ZUGFeRD.pdf'][i];a.click();setExported(true);setTimeout(()=>URL.revokeObjectURL(url),30000);trackEvent('export',{tool:'create-invoice'})}
const missing=groups[step].find(k=>!['reference','payment'].includes(k)&&!v[k].trim());
return <section id="invoice-editor" className="invoice-editor" aria-label={w.editor} data-tool="create-invoice" data-capability="e-rechnung-generator" data-operation="generate" data-state={ready?'success':'idle'}><SiteEvents/><ol className="invoice-steps">{w.steps.map((name,i)=><li key={name} aria-current={step===i?'step':undefined}>{i<step||ready?<button type="button" className="text-control" onClick={()=>{go(i);show(false);setExported(false)}}>{name}</button>:name}</li>)}</ol>{!ready?<form onSubmit={e=>{e.preventDefault();if(missing){e.currentTarget.querySelector<HTMLInputElement>(`[data-tool-input="${missing}"]`)?.focus();return}if(step===3)review();else go(step+1)}}><h2>{w.steps[step]}</h2><div className="invoice-fields">{groups[step].map(k=><label key={k}>{w.fields[k]}<input data-tool-input={k} value={v[k]} required={!['reference','payment'].includes(k)} type={['quantity','price','vat'].includes(k)?'number':k==='date'?'date':'text'} min={k==='quantity'?0.001:k==='price'||k==='vat'?0:undefined} step="any" onChange={e=>{if(completed.current){started.current=false;completed.current=false}startTool();set({...v,[k]:e.target.value})}}/></label>)}</div><div className="invoice-actions"><button type="submit" data-tool-run>{missing?w.wait[step]:w.next[step]}</button><button type="button" className="text-control" onClick={()=>{startTool();set(example);go(3);review()}}>{w.example}</button></div></form>:<div className="invoice-result" data-tool-output aria-live="polite"><h2>{w.files}</h2><p>{v.number}: {v.seller} — {v.buyer}</p><p>{v.quantity} × €{Number(v.price).toFixed(2)}: {v.description}</p><p>{w.net} €{invoice.lineNet.toFixed(2)} + {w.tax} €{invoice.vatAmount.toFixed(2)}</p><strong>{w.total} €{invoice.grandTotal.toFixed(2)}</strong><div className="invoice-actions">{w.downloads.map((label,i)=><button key={label} onClick={()=>download(i)}>{label}</button>)}</div>{exported && reuseVerified && <ReuseOffer/>}</div>}</section>}
