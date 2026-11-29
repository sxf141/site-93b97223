// Acceptance round-trip for the invoice engine (no browser needed).
// Run: npx tsx checks/accept-engine.mts
// Covers the tool-spec samples: basic total, Kleinunternehmer, missing number,
// the malformed-XML validator sample, the txt rejection, and the PDF round trip.
import { computeInvoice } from "@/lib/invoice/compute";
import { generatorReport, missingFieldRows, validatorReport } from "@/lib/invoice/rules";
import { buildUbl, buildCii } from "@/lib/invoice/xml";
import { buildZugferd } from "@/lib/invoice/zugferd";
import { parseXmlText, parseInvoiceFile } from "@/lib/invoice/parse";
import { NotAnEInvoiceError } from "@/lib/invoice/types";
import type { InvoiceInput } from "@/lib/invoice/types";

let failed = 0;
function check(name: string, cond: boolean, detail = "") {
  if (cond) console.log(`ok   ${name}${detail ? " — " + detail : ""}`);
  else { failed += 1; console.log(`FAIL ${name}${detail ? " — " + detail : ""}`); }
}

const basic: InvoiceInput = {
  invoiceNumber: "RE-2026-001", invoiceDate: "2026-11-29",
  sellerName: "Muster Handwerk GmbH", sellerVatId: "DE123456789",
  buyerName: "Stadtwerke Musterstadt GmbH", leitwegId: "04011000-0001234-4711",
  vatRate: 19, kleinunternehmer: false,
  item: { description: "Beratung und Wartung, Juli 2026", quantity: 2, unitPrice: 100 },
};

const c = computeInvoice(basic);
check("basic total 238", c.grandTotal === 238, `got ${c.grandTotal}`);
check("basic net 200", c.lineNet === 200, `got ${c.lineNet}`);
check("basic vat 38", c.vatAmount === 38, `got ${c.vatAmount}`);

const rep = generatorReport(c);
check("report shows total", rep.some((r) => r.text.includes("238")));
check("report has BR rows", rep.some((r) => r.id.startsWith("BR")));

const ubl = buildUbl(c);
check("ubl has number", ubl.includes("RE-2026-001"));
check("ubl no NaN/undefined", !/NaN|undefined/.test(ubl));
check("ubl closing tag", ubl.includes("</Invoice>"));

const cii = buildCii(c);
check("cii has number", cii.includes("RE-2026-001"));
check("cii no NaN/undefined", !/NaN|undefined/.test(cii));

const pdf = buildZugferd(c);
const pdfText = new TextDecoder("latin1").decode(pdf);
check("pdf magic", pdf[0] === 0x25 && pdf[1] === 0x50, `bytes ${pdf[0]} ${pdf[1]}`);
check("pdf size sane", pdf.length > 1500, `${pdf.length} bytes`);
check("pdf carries number", pdfText.includes("RE-2026-001"));
check("pdf af-rel name", pdfText.includes("factur-x.xml"));

const klein: InvoiceInput = {
  ...basic, invoiceNumber: "RE-KU-1", vatRate: 0, kleinunternehmer: true,
  leitwegId: undefined, item: { description: "Gartenpflege", quantity: 1, unitPrice: 50 },
};
const ck = computeInvoice(klein);
check("klein total 50", ck.grandTotal === 50, `got ${ck.grandTotal}`);
check("klein category E", ck.taxCategory === "E");
check("klein reason 19 UStG", (ck.exemptionReason ?? "").includes("19 UStG"), ck.exemptionReason ?? "none");
const repk = generatorReport(ck);
check("klein report mentions 19 UStG", repk.some((r) => r.text.includes("19 UStG")));
check("klein ubl exemption", buildUbl(ck).includes("19 UStG"));

const missing = missingFieldRows({ ...basic, invoiceNumber: "" });
check("missing BT-1 row", missing.some((r) => r.id === "BT-1" || r.bt === "BT-1"), JSON.stringify(missing.map((r) => r.id)));

const sample = Buffer.from(
  "PGludm9pY2UgeG1sbnM9InVybjpvYXNpczpuYW1lczpzcGVjaWZpY2F0aW9uOnVibDpzY2hlbWE6eHNkOkRvY3VtZW50LTIiPjxDQj5SRV8xMDA8L0NCPjwvRG9jdW1lbnQ+",
  "base64",
).toString("utf8");
const pv = parseXmlText(sample);
check("loose scrape RE-100", pv.invoiceNumber === "RE-100", pv.invoiceNumber ?? "none");
const vr = validatorReport(pv);
check("loose report non-empty", vr.length > 0, `${vr.length} rows`);
check("loose report has BR", vr.some((r) => r.id.startsWith("BR")));

let threw = false;
try {
  await parseInvoiceFile({ name: "lese-mich.txt", bytes: new TextEncoder().encode("keine rechnung hier") });
} catch (err) { threw = err instanceof NotAnEInvoiceError; }
check("txt -> NotAnEInvoiceError", threw);

const back = await parseInvoiceFile({ name: "RE-2026-001-zugferd.pdf", bytes: pdf });
check("pdf round-trip number", back.invoiceNumber === "RE-2026-001", back.invoiceNumber ?? "none");
check("pdf round-trip format cii", back.format === "cii", back.format);
check("pdf round-trip total", back.grandTotal === 238, String(back.grandTotal));
const vr2 = validatorReport(back);
check("pdf round-trip core rules pass", vr2.filter((r) => r.ok).length >= 10, `${vr2.filter((r) => r.ok).length}/${vr2.length}`);

const backUbl = await parseInvoiceFile({ name: "ubl.xml", bytes: new TextEncoder().encode(ubl) });
check("ubl round-trip number", backUbl.invoiceNumber === "RE-2026-001", backUbl.invoiceNumber ?? "none");
const vr3 = validatorReport(backUbl);
check("ubl round-trip core rules", vr3.filter((r) => r.ok).length >= 10, `${vr3.filter((r) => r.ok).length}/${vr3.length}`);

console.log(failed === 0 ? "ALL ACCEPTANCE CHECKS PASSED" : `${failed} CHECK(S) FAILED`);
if (failed > 0) process.exit(1);
