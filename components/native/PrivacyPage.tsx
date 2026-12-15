import type { NativeRouteProps } from "./registry";
import { SectionBlock, FaqBlock, Rich } from "../site/PageBits";
import { Frame } from "./Frame";
export default function PrivacyPage({content}: NativeRouteProps){

return <Frame><article className="reading-col ss-container"><div className="ss-container"><div className="ss-container"><header><h1>{content.h1}</h1><Rich text={content.heroText}/></header>
{content.sections.map(s=>{
  const parts = s.id === 'data-categories' && s.body?.match(/^(.+?data:) (.+?\)\.) (.+)$/);
  if (!parts) return <SectionBlock key={s.id} s={s}/>;
  return <section key={s.id} id={s.id} className="section prose">
    <h2>{s.title}</h2><p>{parts[1]}</p>
    <div className="ss-scroll"><table><tbody>
      {parts[2].split(/(?<=\);) /).map(row=>{
        const i = row.indexOf(' (source:');
        return <tr key={row}><th scope="row">{row.slice(0,i)}</th><td>{row.slice(i)}</td></tr>;
      })}
    </tbody></table></div><p>{parts[3]}</p>
  </section>;
})}
<FaqBlock faq={content.faq}/></div></div></article></Frame>;}
