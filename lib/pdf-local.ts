// Free in-browser PDF reading (pdf.js) plus the rule-based field extraction
// the PRD gives the free tier: text PDFs are read locally, nothing is uploaded;
// a scan (no text layer) is reported honestly and the visitor continues by hand.
export type LocalPdfResult =
  | { kind: "text"; text: string; pages: number }
  | { kind: "no-text"; pages: number }
  | { kind: "unreadable" };

export const PDF_LOCAL_DOWNLOAD_HINT = "ca. 1,5 MB";

export async function readPdfLocally(bytes: Uint8Array): Promise<LocalPdfResult> {
  try {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
    const task = pdfjs.getDocument({ data: bytes });
    const doc = await task.promise;
    let text = "";
    for (let p = 1; p <= doc.numPages; p += 1) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      // One line per text row: pdf.js returns short fragments whose y position
      // (transform[5]) tells which belong on the same printed line.
      let lastY = null;
      let line = "";
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const y = item.transform?.[5];
        if (lastY !== null && y !== lastY && Math.abs((y ?? 0) - lastY) > 3) {
          text += line + "\n";
          line = "";
        }
        line += (line && !line.endsWith(" ") && !item.str.startsWith(" ") ? " " : "") + item.str;
        lastY = y ?? lastY;
      }
      text += line + "\n";
      if (text.length > 200000) break;
    }
    const pages = doc.numPages;
    task.destroy();
    const cleaned = text.replace(/\s+/g, " ").trim();
    if (cleaned.length < 40) return { kind: "no-text", pages };
    return { kind: "text", text, pages };
  } catch {
    return { kind: "unreadable" };
  }
}

type Fields = {
  invoiceNumber: string;
  invoiceDate: string;
  sellerName: string;
  sellerVatId: string;
  buyerVatId: string;
  buyerName: string;
  leitwegId: string;
  itemDescription: string;
  itemQuantity: string;
  itemUnitPrice: string;
  vatRate: string;
  kleinunternehmer: boolean;
};

const EMPTY: Fields = {
  invoiceNumber: "",
  invoiceDate: "",
  sellerName: "",
  sellerVatId: "",
  buyerVatId: "",
  buyerName: "",
  leitwegId: "",
  itemDescription: "",
  itemQuantity: "",
  itemUnitPrice: "",
  vatRate: "",
  kleinunternehmer: false,
};

const clean = (s: string | undefined): string => (s ?? "").replace(/\s+/g, " ").trim();

export function extractInvoiceFields(raw: string): Fields {
  const text = raw.replace(/\u00ad/g, "");
  const flat = text.replace(/\s+/g, " ");
  const out: Fields = { ...EMPTY };
  const lines = text
    .split(/\r?\n|[ ]{3,}/)
    .map((l) => l.trim())
    .filter(Boolean);

  const m = (re: RegExp): string => clean(flat.match(re)?.[1]);

  out.invoiceNumber =
    m(/(?:Rechnungs\s*-?\s*(?:nummer|nr\.?)|Rechnung|Invoice(?:\s*(?:No|Number))?)\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9\/\-_.]{1,30})/i) ||
    m(/(?:Nr\.?|Beleg|Belgnr)\s*[:#]\s*([A-Za-z0-9][A-Za-z0-9\/\-_.]{1,30})/i);
  out.invoiceDate =
    m(/(?:Rechnungs\s*-?\s*datum|Leistungsdatum|Datum|Ausstellungsdatum|vom)\s*[:.]?\s*(\d{1,2}\.\s?\d{1,2}\.\s?\d{4}|\d{4}-\d{2}-\d{2})/i) ||
    m(/(\d{1,2}\.\s?\d{1,2}\.\s?20\d{2})/);
  out.leitwegId = m(/Leitweg\s*-?\s*(?:ID|Kennung)?\s*[:#]?\s*([0-9A-Fa-f]{2}(?:[0-9A-Fa-f-]{6,})[0-9A-Fa-f])/);
  const vatIds = Array.from(
    text.toUpperCase().matchAll(/(?:USt[\s-]*IdNr\.?|Umsatzsteuer[\s-]*Identifikationsnummer|VAT\s*(?:ID|No\.?))\s*[:.]?\s*([A-Z]{2}[\s\u00a0]?[A-Z0-9][A-Z0-9\s\u00a0]{4,16}[A-Z0-9])/g),
    (x) => x[1].replace(/\s+/g, ""),
  );
  out.sellerVatId = vatIds[0] ?? "";
  out.buyerVatId = vatIds[1] ?? "";
  out.kleinunternehmer = /\u00a7\s*19|Kleinunternehmer|no VAT|small business/i.test(flat);
  out.vatRate = m(/(\d{1,2})\s*%\s*(?:MwSt|USt|Umsatzsteuer|VAT)/i) || m(/(?:MwSt|USt|Umsatzsteuer|VAT)[^%]{0,20}?(\d{1,2})\s*%/i);
  out.itemUnitPrice =
    m(/Einzelpreis\s*[:.]?\s*(\d{1,3}(?:[.\u00a0]\d{3})*[.,]\d{2})\s*(?:€|EUR)/i) ||
    m(/(?:Gesamt(?:betrag)?|Summe|Gesamtsumme|Rechnungsbetrag|Total|Amount due)[^0-9\n]{0,40}?(\d{1,3}(?:[.\u00a0]\d{3})*,\d{2})\s*(?:€|EUR)/i) ||
    m(/(?:€|EUR)\s?(\d{1,3}(?:[.\u00a0]\d{3})*,\d{2})/) ||
    m(/(\d{1,3}(?:[.\u00a0]\d{3})*,\d{2})\s*(?:€|EUR)/);
  out.itemQuantity =
    m(/(?:Menge|Anzahl|Qty)\s*[:.]?\s*(\d+[.,]?\d*)/i) ||
    m(/(\d+[.,]?\d*)\s*(?:Stück|Stueck|Std\.?|Stunden|h|x)\b/i) ||
    m(/(?:Pos\.?|Position)\s*\d+\s+[^,\n]{3,60},\s*(?:[^,\n]{3,40},\s*)?(\d+[.,]?\d*)\s*(?:Stück|Stueck|Std|Stunden|h|x)\b/i);
  const stop = /\b(?:Einzelpreis|Netto|Brutto|Gesamt|Menge|Anzahl|USt|MwSt|EUR|€)/i;
  for (const l of lines) {
    const d =
      l.match(/(?:Leistung|Beschreibung der Leistung|Gegenstand)\s*[:\-]?\s*(.{3,80})/i)?.[1] ??
      l.match(/\d+[.,]?\d*\s+(?:Stück|Stueck|Std\.?|Stunden|h|x)\s+(.{3,80})/i)?.[1] ??
      l.match(/(?:Pos\.?|Position)\s*\d+\s*(.{3,80})/i)?.[1];
    if (d) {
      const c = clean(d.split(stop)[0]).replace(/[,\s]+$/, "");
      if (c.length >= 3) {
        out.itemDescription = c;
        break;
      }
    }
  }
  // Seller: the name in the first lines of the page (the letterhead); buyer: first line after "An"/"Kunde"/"Empfänger".
  const head = lines.slice(0, 8).filter((l) => l.length > 2 && !/Rechnung|Invoice|Datum|Ausgestellt|Belegdatum|Erstellt am/i.test(l));
  out.sellerName = clean(head[0]);
  for (let i = 0; i < lines.length; i += 1) {
    if (/^(An|Kunde|Empfänger|Adressat|Bill to)\b/i.test(lines[i])) {
      out.buyerName = clean(lines[i].replace(/^(An|Kunde|Empfänger|Adressat|Bill to)\s*[:\-]?\s*/i, "")) || clean(lines[i + 1]);
      break;
    }
  }
  return out;
}

export function countFilled(f: Fields): number {
  return (Object.keys(f) as (keyof Fields)[]).filter((k) => {
    const v = f[k];
    return typeof v === "boolean" ? v : v !== "";
  }).length;
}
