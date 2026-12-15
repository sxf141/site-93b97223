import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function TermsPage({content}: NativeRouteProps){

const ownership = content.sections.filter(s => ['your-content','intellectual-property'].includes(s.id));
return <Frame><article className="reading-col ss-container ss-lines"><div><div className="ss-container"><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>
{content.sections.map(s => ownership.includes(s) ? s === ownership[0] && (
  <div key={s.id} className="ss-scroll"><table><tbody>
    {ownership.map(row => <tr key={row.id} id={row.id}>
      <th scope="row">{row.title}</th><td><Rich text={row.body}/></td>
    </tr>)}
  </tbody></table></div>
) : <SectionBlock key={s.id} s={s}/>)}
<FaqBlock faq={content.faq}/></div></div></article></Frame>;}
