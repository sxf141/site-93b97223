import type {ReactNode} from 'react';
import {PageCss} from '../site/PageBits';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
export function Frame({children}:{children:ReactNode}){return <><PageCss/><SiteHeader/><main id="main-content" className="invoice-body">{children}</main><SiteFooter/></>}
