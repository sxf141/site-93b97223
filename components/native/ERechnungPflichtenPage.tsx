import ComparePage from "./ComparePage";
import type { NativeRouteProps } from "./registry";

// Adapt the copywriter's Markdown overview to the shared guide table.
export default function ERechnungPflichtenPage(props: NativeRouteProps) {
  const sections = props.content.sections.map(section => {
    if (section.id !== "schnelluebersicht" || !section.body) return section;
    const [columns, , ...rows] = section.body.trim().split("\n").map(line =>
      line.trim().slice(1, -1).split("|").map(cell => cell.trim())
    );
    return { ...section, body: "", table: { columns, rows: rows.map(cells => ({ cells })) } };
  });
  return <ComparePage {...props} content={{ ...props.content, sections }} />;
}
