'use client';
import {useState} from 'react';
import {zipSync,strToU8} from 'fflate';
import {libraryWords as w} from '@/lib/ui-strings';

export type Limits={saved_customers:number,saved_items:number,saved_templates:number,invoices_per_run:number};
type Entry=Record<string,string>;
type RecordSet={customers:Entry[],items:Entry[],templates:Entry[]};
const keys={customers:['buyer','buyerStreet','buyerPostcode','buyerCity','reference'],items:['description','quantity','price','vat'],templates:['seller','street','postcode','city','description','quantity','price','vat','payment']};
export function InvoiceLibrary({values,limits,storageKey,apply,xml}:{values:Entry,limits:Limits,storageKey:string,apply:(entry:Entry)=>void,xml:string|null}) {
  const [records,update]=useState<RecordSet|null>(()=>{try{return JSON.parse(localStorage.getItem(storageKey) || '{"customers":[],"items":[],"templates":[]}')}catch{return null}});
  const [queue,setQueue]=useState<{number:string,xml:string}[]>([]);
  const [status,tell]=useState('');
  function persist(data:RecordSet){try{localStorage.setItem(storageKey,JSON.stringify(data));update(data);tell(w.saved)}catch{tell(w.failed)}}
  function download(){try{
    const files=Object.fromEntries(queue.map((entry,i)=>[`${i+1}-${entry.number.replace(/[^a-z0-9_-]/gi,'_')}.xml`,strToU8(entry.xml)]));
    const bytes=new Uint8Array(zipSync(files));
    const url=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));
    const a=document.createElement('a');a.href=url;a.download='XRechnung.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);tell(w.downloaded);
  } catch {tell(w.failed)}}
  return <details className="invoice-library"><summary>{w.library}</summary><p>{w.local}</p>
  {records?(Object.keys(keys) as (keyof RecordSet)[]).map(kind=>{
    const rows=records[kind],max=limits[`saved_${kind}`];
    return <div key={kind}><strong>{w[kind]} ({rows.length}/{max})</strong>{xml && <button type="button" className="text-control" onClick={()=>{
      if(rows.length>=max)return tell(w.full);
      const entry=Object.fromEntries(keys[kind].map(k=>[k,values[k]]));
      persist({...records,[kind]:[...rows,entry]});
    }}>{w.save} {w[kind]}</button>}
    {rows.map((r,i)=><div key={i}><button type="button" className="text-control" onClick={()=>{apply(r);tell(w.loaded)}}>{w.use} {[r.buyer,r.seller,r.description,r.price].filter(Boolean).join(', ')}</button><button type="button" className="text-control" onClick={()=>persist({...records,[kind]:rows.filter((_,j)=>i!==j)})}>{w.remove}</button></div>)}</div>
  }):<p>{w.failed}</p>}
  {limits.invoices_per_run>1 && <div><strong>{w.batch} ({queue.length}/{limits.invoices_per_run})</strong>
  {xml && <button className="text-control" type="button" onClick={()=>{if(queue.length>=limits.invoices_per_run)return tell(w.full);if(queue.some(q=>q.number===values.number))return tell(w.duplicate);setQueue([...queue,{number:values.number,xml}]);tell(w.added)}}>{w.add}</button>}
  {queue.map((entry,i)=><div key={entry.number}>{entry.number} <button type="button" className="text-control" onClick={()=>setQueue(queue.filter((_,j)=>i!==j))}>{w.remove}</button></div>)}
  {!!queue.length && <button type="button" className="text-control" onClick={download}>{w.zip}</button>}</div>}
  <p role="status">{status}</p></details>
}
