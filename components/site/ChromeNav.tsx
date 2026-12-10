'use client';
import {usePathname} from 'next/navigation';
import {AccountArea} from '@/components/AccountArea';
import {chromeWords as w} from '@/lib/ui-strings';
export function ChromeNav({nav,logo}:{nav:{href:string;label:string}[];logo:string}){
 const path=usePathname();
 const links=nav.filter(link=>link.href!=='/anmelden/').map(link=><a key={link.href} href={link.href} aria-current={path.replace(/\/$/,'')===link.href.replace(/\/$/,'')?'page':undefined}>{link.label}</a>);
 return <><a className="invoice-skip" href="#main-content">{w.skip}</a><header className="invoice-bar"><div className="invoice-width"><a className="invoice-brand" href="/"><img src={logo} width="30" height="30" alt=""/>{w.brand}</a><nav className="invoice-desktop">{links}</nav><div className="invoice-account"><AccountArea/></div><details className="invoice-menu"><summary>{w.menu}</summary><nav>{links}<AccountArea layout="list"/></nav></details></div></header></>
}
