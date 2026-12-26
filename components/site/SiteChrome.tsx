'use client';
import {AccountArea} from '@/components/AccountArea';
import {SiteEvents} from '@/components/SiteEvents';
import {usePathname} from 'next/navigation';
import type {SiteConfig} from '@/lib/site-config';
import {chromeWords as w} from '@/lib/ui-strings';

export function SiteHeader({config,currentPath}:{config: SiteConfig; currentPath?: string}){
 const pathname=usePathname();
 const path=(currentPath || pathname || '/').replace(/\/$/, '');
 const link=(item:{label:string;href:string})=><a key={item.href} href={item.href} aria-current={path===item.href.replace(/\/$/,'')?'page':undefined}>{item.label}</a>;
 const links=config.nav.map(link);
 return <><SiteEvents/><a className="invoice-skip" href="#main-content">{w.skip}</a><header className="invoice-bar"><div className="invoice-width"><a className="invoice-brand" href="/">{config.brandLogo && <img src={config.brandLogo} width="30" height="30" alt=""/>}{w.brand}</a><nav className="invoice-desktop">{links}{config.navGroups?.map(g=><details className="guide-menu" key={g.label}><summary>{g.label}</summary><div>{g.items.map(link)}</div></details>)}</nav><div className="invoice-account"><AccountArea/></div><details className="invoice-menu"><summary>{w.menu}</summary><nav>{links}{config.navGroups?.flatMap(g=>g.items.map(link))}<AccountArea layout="list"/></nav></details></div></header></>
}
export function SiteFooter({config}:{config: SiteConfig}){return <footer className="invoice-footer"><div className="invoice-width"><div className="invoice-links">{config.footerGroups?.map(group=><div key={group.title}><h2>{group.title}</h2>{group.links.map(link=><a key={link.href} href={link.href}>{link.label}</a>)}</div>)}</div><p>{config.footerNote}</p></div></footer>}
