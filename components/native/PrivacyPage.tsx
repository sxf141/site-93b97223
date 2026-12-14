import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function PrivacyPage({content}: NativeRouteProps){

return <Frame><div className="reading-col"><article className="ss-container"><div className="ss-container"><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>
{content.sections.map(s=><SectionBlock key={s.id} s={s}/>)}
<FaqBlock faq={content.faq}/></div></article></div></Frame>;}
