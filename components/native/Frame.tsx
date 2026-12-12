import type {ReactNode} from 'react';
import {PageCss} from '../site/PageBits';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {siteConfig} from '@/lib/site-config';
export function Frame({children,className}:{children:ReactNode;className?:string}){return <><PageCss/><SiteHeader config={siteConfig}/><main id="main-content" className={["invoice-body",className].filter(Boolean).join(" ")}>{children}</main><SiteFooter config={siteConfig}/></>}
