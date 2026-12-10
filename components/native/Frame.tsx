import type { ReactNode } from 'react';
import { PageCss } from '../site/PageBits';
export function Frame({children}:{children:ReactNode}){return <><PageCss/><header className="invoice-nav"><a href="/">E Rechnung Erstellen</a><nav><a href="/e-rechnung-pruefen/">File checks</a> · <a href="/pricing/">Pricing</a></nav></header><main id="main-content" className="invoice-body">{children}</main><footer className="invoice-nav"><a href="/contact/">Contact</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="/impressum/">Legal notice</a></footer></>}
