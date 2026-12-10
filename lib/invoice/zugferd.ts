// ZUGFeRD 2 / Factur-X writer: builds a PDF 1.7 document with the PDF/A-3
// profile (XMP pdfaid part 3 conformance B), an sRGB OutputIntent and the
// CII invoice XML embedded as factur-x.xml (AFRelationship /Alternative).
// Pure TS, no dependency; ~10 KB of output per invoice.

import { isoDateDe, moneyDe } from "./compute";
import type { ComputedInvoice } from "./types";
import { buildCii } from "./xml";

const XML_NAME = "factur-x.xml";

const WIN_ANSI_CP1252: Record<number, number> = {
  0x20ac: 0x80, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85,
  0x2020: 0x86, 0x2021: 0x87, 0x02c6: 0x88, 0x2030: 0x89, 0x0160: 0x8a,
  0x2039: 0x8b, 0x0152: 0x8c, 0x017d: 0x8e, 0x2018: 0x91, 0x2019: 0x92,
  0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97,
  0x02dc: 0x98, 0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b, 0x0153: 0x9c,
  0x017e: 0x9e, 0x0178: 0x9f,
};

/** Text bytes for a WinAnsiEncoding PDF string: Latin-1 as is, the
 *  cp1252-only signs (€, –, „“) by their WinAnsi code. */
function latin1Bytes(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let k = 0; k < s.length; k++) {
    const c = s.charCodeAt(k);
    out[k] = WIN_ANSI_CP1252[c] ?? (c & 0xff);
  }
  return out;
}

function joinBytes(parts: Uint8Array[]): Uint8Array {
  let len = 0;
  for (const p of parts) len += p.length;
  const out = new Uint8Array(len);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

function pdfEscape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function pad(n: number, width: number): string {
  return String(n).padStart(width, "0");
}

function pdfDate(d: Date): string {
  return (
    `D:${d.getUTCFullYear()}` +
    pad(d.getUTCMonth() + 1, 2) +
    pad(d.getUTCDate(), 2) +
    pad(d.getUTCHours(), 2) +
    pad(d.getUTCMinutes(), 2) +
    pad(d.getUTCSeconds(), 2) +
    "+00'00'"
  );
}

function xmpInstant(stamp: string): string {
  const m = /^D:(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(stamp);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z` : stamp;
}

function xmpMetadata(inv: ComputedInvoice, stamp: string): string {
  const title = `Rechnung ${inv.input.invoiceNumber}`;
  return `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">
   <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${title}</rdf:li></rdf:Alt></dc:title>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">
   <pdf:Producer>E Rechnung Erstellen</pdf:Producer>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/">
   <xmp:CreateDate>${xmpInstant(stamp)}</xmp:CreateDate>
   <xmp:CreatorTool>E Rechnung Erstellen</xmp:CreatorTool>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">
   <pdfaid:part>3</pdfaid:part>
   <pdfaid:conformance>B</pdfaid:conformance>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:Data:1">
   <fx:DocumentType>INVOICE</fx:DocumentType>
   <fx:DocumentFileName>${XML_NAME}</fx:DocumentFileName>
   <fx:Version>1.0</fx:Version>
   <fx:ConformanceLevel>XRECHNUNG</fx:ConformanceLevel>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}

// Minimal but valid ICC v2 RGB profile (sRGB primaries, gamma 2.2, D50 PCS).
function buildIcc(now: Date): Uint8Array {
  const fixed = (v: number): number => Math.round(v * 65536);
  const be32 = (v: number): number[] => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
  const sig = (s: string): number[] => [s.charCodeAt(0), s.charCodeAt(1), s.charCodeAt(2), s.charCodeAt(3)];

  const descTag = (name: string): Uint8Array => {
    const ascii = latin1Bytes(name);
    const size = 4 + 4 + 4 + ascii.length + 1 + 4 + 4 + 2 + 1 + 67;
    const head = [...sig("desc"), 0, 0, 0, 0, ...be32(ascii.length + 1)];
    const body = new Uint8Array(size);
    let at = 0;
    for (const b of head) body[at++] = b;
    for (const b of ascii) body[at++] = b;
    body[at++] = 0;
    for (const b of be32(0)) body[at++] = b; // unicode language code
    for (const b of be32(0)) body[at++] = b; // unicode count
    body[at++] = 0; body[at++] = 0; // scriptcode
    body[at++] = 0; // scriptcode count
    at += 67; // scriptcode data
    return body;
  };
  const xyzTag = (x: number, y: number, z: number): Uint8Array => {
    const body = new Uint8Array(20);
    let at = 0;
    for (const b of [...sig("XYZ "), 0, 0, 0, 0, ...be32(fixed(x)), ...be32(fixed(y)), ...be32(fixed(z))]) body[at++] = b;
    return body;
  };
  const curvTag = (): Uint8Array => {
    const body = new Uint8Array(16);
    let at = 0;
    for (const b of [...sig("curv"), 0, 0, 0, 0, ...be32(1), ...be32(Math.round(2.2 * 256))]) body[at++] = b;
    return body;
  };

  const tags: { name: string; data: Uint8Array }[] = [
    { name: "bTRC", data: curvTag() },
    { name: "cprt", data: descTag("sRGB (public domain)") },
    { name: "desc", data: descTag("sRGB IEC61966-2.1") },
    { name: "gTRC", data: curvTag() },
    { name: "gXYZ", data: xyzTag(0.3851, 0.7169, 0.0971) },
    { name: "rTRC", data: curvTag() },
    { name: "rXYZ", data: xyzTag(0.436, 0.2225, 0.0139) },
    { name: "wtpt", data: xyzTag(0.9642, 1.0, 0.8249) },
  ];

  const tableOffset = 128 + 4 + tags.length * 12;
  let dataSize = 0;
  const placed = tags.map((t) => {
    const off = tableOffset + dataSize;
    dataSize += t.data.length;
    return { name: t.name, off, size: t.data.length, data: t.data };
  });
  const totalSize = tableOffset + dataSize;
  const out = new Uint8Array(totalSize);
  let at = 0;
  // header
  for (const b of be32(totalSize)) out[at++] = b;
  for (const b of be32(0)) out[at++] = b; // preferred CMM
  for (const b of be32(0x02100000)) out[at++] = b; // version 2.1
  for (const b of sig("mntr")) out[at++] = b;
  for (const b of sig("RGB ")) out[at++] = b;
  for (const b of sig("XYZ ")) out[at++] = b;
  for (const b of be32(now.getUTCFullYear())) out[at++] = b; // date
  for (const b of be32((now.getUTCMonth() + 1) * 256 + now.getUTCDate())) out[at++] = b;
  for (const b of be32((now.getUTCHours()) * 256 + now.getUTCMinutes())) out[at++] = b;
  for (const b of sig("acsp")) out[at++] = b;
  for (const b of be32(0)) out[at++] = b; // platform
  for (const b of be32(0)) out[at++] = b; // flags
  for (const b of be32(0)) out[at++] = b; // manufacturer
  for (const b of be32(0)) out[at++] = b; // model
  for (const b of be32(0)) out[at++] = b; // attributes
  for (const b of be32(0)) out[at++] = b;
  out[at++] = 0; // rendering intent (perceptual)
  for (const b of be32(fixed(0.9642))) out[at++] = b; // illuminant D50
  for (const b of be32(fixed(1.0))) out[at++] = b;
  for (const b of be32(fixed(0.8249))) out[at++] = b;
  for (const b of be32(0)) out[at++] = b; // creator
  // tag table
  for (const b of be32(tags.length)) out[at++] = b;
  for (const t of placed) {
    for (const b of sig(t.name)) out[at++] = b;
    for (const b of be32(t.off)) out[at++] = b;
    for (const b of be32(t.size)) out[at++] = b;
  }
  for (const t of placed) {
    out.set(t.data, t.off);
  }
  return out;
}

function pageContent(inv: ComputedInvoice): string {
  const i = inv.input;
  const rows = [
    `Rechnung ${i.invoiceNumber}`,
    `Rechnungsdatum: ${isoDateDe(i.invoiceDate)}`,
    `Verkäufer: ${i.sellerName}`,
    i.sellerVatId ? `USt-IdNr.: ${i.sellerVatId}` : "",
    `Rechnungsempfänger: ${i.buyerName}`,
    i.leitwegId ? `Käuferreferenz: ${i.leitwegId}` : "",
    `Leistung: ${i.item.description}`,
    `Menge: ${i.item.quantity} × ${moneyDe(i.item.unitPrice)} EUR (netto)`,
    `Nettobetrag: ${moneyDe(inv.lineNet)} EUR`,
    inv.taxCategory !== "E"
      ? `Umsatzsteuer ${String(i.vatRate)} %: ${moneyDe(inv.vatAmount)} EUR`
      : inv.exemptionReason ?? "",
    `Gesamtbetrag (brutto): ${moneyDe(inv.grandTotal)} EUR`,
  ].filter((l) => l.length > 0);
  return (
    rows
      .map((l, idx) => `BT /F1 ${idx === 0 ? 14 : 10} Tf 56 ${800 - idx * 20} Td (${pdfEscape(l)}) Tj ET`)
      .join("\n") + "\n"
  );
}

export function buildZugferd(inv: ComputedInvoice): Uint8Array {
  const xml = new TextEncoder().encode(buildCii(inv));
  const now = new Date();
  const stamp = pdfDate(now);
  const icc = buildIcc(now);
  const content = latin1Bytes(pageContent(inv));
  const xmp = new TextEncoder().encode(xmpMetadata(inv, stamp));

  const catalog = `<< /Type /Catalog /Pages 2 0 R /Lang (de-DE) /Metadata 6 0 R /MarkInfo << /Marked true >> /AF [8 0 R] /Names << /EmbeddedFiles << /Names [(${XML_NAME}) 8 0 R] >> >> /OutputIntents [9 0 R] >>`;
  const pages = `<< /Type /Pages /Kids [3 0 R] /Count 1 >>`;
  const page = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>`;
  const font = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`;
  const embDict = `<< /Type /EmbeddedFile /Subtype /text#2Fxml /Length ${xml.length} /Params << /ModDate (${stamp}) >> >>`;
  const filespec = `<< /Type /Filespec /F (${XML_NAME}) /UF (${XML_NAME}) /EF << /F 7 0 R /UF 7 0 R >> /Desc (ZUGFeRD-Rechnungsdaten \\(CII\\)) /AFRelationship /Alternative >>`;
  const outputIntent = `<< /Type /OutputIntent /S /GTS_PDFA1 /OutputConditionIdentifier (sRGB IEC61966-2.1) /Info (sRGB IEC61966-2.1) /RegistryName (http://www.color.org) /DestOutputProfile 10 0 R >>`;
  const info = `<< /Title (Rechnung ${pdfEscape(inv.input.invoiceNumber)}) /Producer (E Rechnung Erstellen) /CreationDate (${stamp}) /ModDate (${stamp}) >>`;

  const objects: { dict: string; payload?: Uint8Array }[] = [
    { dict: catalog },
    { dict: pages },
    { dict: page },
    { dict: `<< /Length ${content.length} >>`, payload: content },
    { dict: font },
    { dict: `<< /Type /Metadata /Subtype /XML /Length ${xmp.length} >>`, payload: xmp },
    { dict: embDict, payload: xml },
    { dict: filespec },
    { dict: outputIntent },
    { dict: `<< /N 3 /Alternate /DeviceRGB /Length ${icc.length} >>`, payload: icc },
    { dict: info },
  ];

  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let total = 0;
  const pushStr = (s: string): void => {
    parts.push(latin1Bytes(s));
    total += s.length;
  };
  const pushBytes = (b: Uint8Array): void => {
    parts.push(b);
    total += b.length;
  };

  pushStr("%PDF-1.7\n%\u00E2\u00E3\u00CF\u00D3\n");
  objects.forEach((obj, idx) => {
    offsets.push(total);
    pushStr(`${idx + 1} 0 obj\n${obj.dict}\n`);
    if (obj.payload) {
      pushStr("stream\n");
      pushBytes(obj.payload);
      pushStr("\nendstream\n");
    }
    pushStr("endobj\n");
  });
  const xrefAt = total;
  const size = objects.length + 1;
  let xref = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (const off of offsets) xref += `${pad(off, 10)} 00000 n \n`;
  xref += `trailer\n<< /Size ${size} /Root 1 0 R /Info 11 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`;
  pushStr(xref);
  return joinBytes(parts);
}
