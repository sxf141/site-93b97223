import { InvoiceEditor } from './InvoiceEditor';
import type { NativeRouteProps } from './registry';
import { SectionBlock, FaqBlock, Rich } from '../site/PageBits';
import { Frame } from './Frame';

export default function HomePage({ content }: NativeRouteProps) {
  return <Frame>
    <header><h1 className="text-display">{content.h1}</h1></header>
    <InvoiceEditor />
    <div className="invoice-guide">
      <div className="prose"><Rich text={content.heroText} /></div>
      {content.sections.map((s, index) => <div key={s.id}>
        {index === content.sections.length - 1 && <FaqBlock faq={content.faq} />}
        <SectionBlock s={s} />
      </div>)}
    </div>
  </Frame>;
}
