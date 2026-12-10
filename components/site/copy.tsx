// The site's own copy renderer: approved copy uses exactly two inline marks,
// [text](href) and **bold**, and every page and the chrome print prose through
// this one shared helper so links become real <a> elements and bold becomes
// <strong> — never visible brackets. Client-safe: pages (server components)
// and the chrome (client components) both import it.
import type { ReactNode } from "react";

export function inlineCopy(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      out.push(
        <a key={`${keyBase}-${i++}`} href={m[2]}>
          {m[1]}
        </a>,
      );
    } else {
      out.push(<strong key={`${keyBase}-${i++}`}>{m[3]}</strong>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
