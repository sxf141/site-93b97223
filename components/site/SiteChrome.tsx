import config from '@/lib/site-config.json';
import {ChromeNav} from './ChromeNav';
export function SiteHeader(){return <ChromeNav nav={config.nav} logo={config.brandLogo}/>;}
export function SiteFooter(){return <footer className="invoice-footer"><div className="invoice-width"><div className="invoice-links">{config.footerGroups.map(group=><div key={group.title}><h2>{group.title}</h2>{group.links.map(link=><a key={link.href} href={link.href}>{link.label}</a>)}</div>)}</div><p>{config.footerNote}</p></div></footer>}
