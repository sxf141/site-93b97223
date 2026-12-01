// Writes public/beispiele/rechnung.pdf: the site's own sample invoice (a made-up
// tradesman's invoice, no real company), free to use. Plain text, one page.
import { writeFileSync, mkdirSync } from "node:fs";
const lines = [
  ["B", 20, "RECHNUNG  R-2025-047"],
  ["R", 14, "Ausgestellt am 14.11.2025"],
  ["R", 10, ""],
  ["R", 13, "Musterbetrieb Holzbau GmbH"],
  ["R", 13, "Werkstattweg 12, 20095 Hamburg"],
  ["R", 13, "USt-IdNr. DE 123 456 789"],
  ["R", 10, ""],
  ["R", 13, "An: Beispiel AG, Einkauf, Hauptstrasse 3, 10115 Berlin"],
  ["R", 13, "Leitweg-ID: 991-12345-67890-12"],
  ["R", 10, ""],
  ["R", 13, "Pos 1  Treppenhaus-Insteg, Buche, 12 Stueck"],
  ["R", 13, "        Einzelpreis 84.50 EUR   Netto 1014.00 EUR"],
  ["R", 13, "Pos 2  Montage vor Ort, 6.5 Stunden"],
  ["R", 13, "        Einzelpreis 62.00 EUR   Netto 403.00 EUR"],
  ["R", 10, ""],
  ["R", 13, "Nettobetrag                 1417.00 EUR"],
  ["R", 13, "Umsatzsteuer 19 %            269.23 EUR"],
  ["B", 15, "Gesamtbetrag                1686.23 EUR"],
  ["R", 10, ""],
  ["R", 13, "Zahlbar bis 14.12.2025"],
  ["R", 13, "IBAN DE89 3704 0044 0532 0130 00, Musterbank"],
  ["R", 11, ""],
  ["R", 9, "Beispielrechnung von einvoicecheck.com - frei verwendbar, alle Angaben erfunden."],
];
const esc = (s) => s.replace(/[\\()]/g, (c) => "\\" + c);
let stream = "BT /F1 11 Tf 50 780 Td 16 TL\n";
for (const [f, size, text] of lines) {
  stream += `/${f} ${size} Tf (${esc(text)}) Tj T*\n`;
}
stream += "ET";
const objs = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R /R 6 0 R /B 7 0 R >> >> /Contents 4 0 R >>",
  `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
];
let pdf = "%PDF-1.4\n";
const offs = [];
objs.forEach((o, i) => { offs.push(Buffer.byteLength(pdf)); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
const xref = Buffer.byteLength(pdf);
pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
for (const o of offs) pdf += `${String(o).padStart(10, "0")} 00000 n \n`;
pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
mkdirSync("public/beispiele", { recursive: true });
writeFileSync("public/beispiele/rechnung.pdf", pdf, "latin1");
console.log("wrote public/beispiele/rechnung.pdf", Buffer.byteLength(pdf), "bytes");
