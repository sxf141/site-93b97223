// Lenient EN 16931 input parser for the Prüfung (validator) tool.
// Accepts UBL Invoice, UBL CreditNote and CII CrossIndustryInvoice XML
// (namespace-agnostic, so nonstandard exporters still get a report) and
// ZUGFeRD/Factur-X PDFs with an embedded invoice XML. Anything else throws
// NotAnEInvoiceError, which the tool renders as its honest error card.

import { NotAnEInvoiceError, type ParsedInvoice } from "./types";

function latin1Text(bytes: Uint8Array): string {
  let s = "";
  const chunk = 0x8000;
  for (let k = 0; k < bytes.length; k += chunk) {
    s += String.fromCharCode(...bytes.subarray(k, k + chunk));
  }
  return s;
}

async function inflate(data: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate"));
    const buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

function num(text?: string | null): number | undefined {
  if (!text) return undefined;
  const n = Number(text.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
}

function firstText(root: Document | Element, localNames: string[]): string | undefined {
  for (const name of localNames) {
    const els = root.getElementsByTagNameNS("*", name);
    for (let k = 0; k < els.length; k++) {
      const t = els[k].textContent?.trim();
      if (t) return t;
    }
  }
  return undefined;
}

function firstEl(root: Document | Element, localName: string): Element | undefined {
  const els = root.getElementsByTagNameNS("*", localName);
  return els.length > 0 ? els[0] : undefined;
}

function normalizeIssueDate(raw?: string): string | undefined {
  if (!raw) return undefined;
  const compact = /^(\d{4})(\d{2})(\d{2})$/.exec(raw);
  if (compact) return `${compact[1]}-${compact[2]}-${compact[3]}`;
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  return iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : raw;
}

function parseUbl(doc: Document): ParsedInvoice {
  const p: ParsedInvoice = { format: "ubl", lines: [] };
  const root = doc.documentElement;
  p.invoiceNumber = firstText(root, ["ID", "InvoiceNumber"]);
  p.issueDate = normalizeIssueDate(firstText(root, ["IssueDate"]));
  const supplier = firstEl(root, "AccountingSupplierParty");
  if (supplier) {
    p.sellerName = firstText(supplier, ["Name"]);
    p.sellerVatId = firstText(supplier, ["CompanyID"]);
  }
  const customer = firstEl(root, "AccountingCustomerParty");
  if (customer) p.buyerName = firstText(customer, ["Name"]);
  p.leitwegId = firstText(root, ["BuyerReference"]);
  const lines = root.getElementsByTagNameNS("*", "InvoiceLine");
  for (let k = 0; k < lines.length; k++) {
    const el = lines[k];
    p.lines.push({
      description: firstText(el, ["Name"]),
      quantity: num(firstText(el, ["InvoicedQuantity", "Quantity"])),
      unitPrice: num(firstText(el, ["PriceAmount"])),
      lineNet: num(firstText(el, ["LineExtensionAmount"])),
    });
  }
  const totals = firstEl(root, "LegalMonetaryTotal");
  if (totals) {
    p.lineNet = num(firstText(totals, ["TaxExclusiveAmount", "LineExtensionAmount"]));
    p.grandTotal = num(firstText(totals, ["PayableAmount"]));
  }
  const taxTotal = firstEl(root, "TaxTotal");
  if (taxTotal) p.vatAmount = num(firstText(taxTotal, ["TaxAmount"]));
  const subtotal = firstEl(root, "TaxSubtotal");
  p.vatRate = num(firstText(subtotal ?? doc, ["Percent"]));
  p.currency = firstText(doc, ["DocumentCurrencyCode"]);
  // Lenient fallback: odd exporters wrap the number in an unexpected element
  // (e.g. <CB>); scan every element once for a plausible identifier.
  if (!p.invoiceNumber) {
    const all = doc.getElementsByTagName("*");
    for (let k = 0; k < all.length; k++) {
      const ln = all[k].localName;
      if (/^(id|invoicenumber|number|cb|reference|invoiceid|documentid)$/i.test(ln)) {
        const t = all[k].textContent?.trim();
        if (t && !/^urn:/.test(t)) {
          p.invoiceNumber = t;
          break;
        }
      }
    }
  }
  return p;
}

function parseCii(doc: Document): ParsedInvoice {
  const p: ParsedInvoice = { format: "cii", lines: [] };
  const exch = firstEl(doc, "ExchangedDocument");
  if (exch) {
    p.invoiceNumber = firstText(exch, ["ID"]);
    p.issueDate = normalizeIssueDate(firstText(exch, ["DateTimeString", "IssueDateTime"]));
  }
  const agreement = firstEl(doc, "ApplicableHeaderTradeAgreement");
  if (agreement) {
    const seller = firstEl(agreement, "SellerTradeParty");
    if (seller) {
      p.sellerName = firstText(seller, ["Name"]);
      p.sellerVatId = firstText(seller, ["ID"]);
    }
    const buyer = firstEl(agreement, "BuyerTradeParty");
    if (buyer) p.buyerName = firstText(buyer, ["Name"]);
    p.leitwegId = firstText(agreement, ["BuyerReference"]);
  }
  const lineItems = doc.getElementsByTagNameNS("*", "IncludedSupplyChainTradeLineItem");
  for (let k = 0; k < lineItems.length; k++) {
    const el = lineItems[k];
    p.lines.push({
      description: firstText(el, ["Name"]),
      quantity: num(firstText(el, ["BilledQuantity"])),
      unitPrice: num(firstText(el, ["ChargeAmount"])),
      lineNet: num(firstText(el, ["LineTotalAmount"])),
    });
  }
  const settlement = firstEl(doc, "ApplicableHeaderTradeSettlement");
  if (settlement) {
    p.currency = firstText(settlement, ["InvoiceCurrencyCode"]);
    p.vatRate = num(firstText(settlement, ["RateApplicablePercent"]));
    const sums = firstEl(settlement, "SpecifiedTradeSettlementHeaderMonetarySummation");
    if (sums) {
      p.lineNet = num(firstText(sums, ["LineTotalAmount", "TaxBasisTotalAmount"]));
      p.vatAmount = num(firstText(sums, ["TaxTotalAmount"]));
      p.grandTotal = num(firstText(sums, ["DuePayableAmount", "GrandTotalAmount"]));
    }
  }
  if (!p.invoiceNumber) {
    const all = doc.getElementsByTagName("*");
    for (let k = 0; k < all.length; k++) {
      const ln = all[k].localName;
      if (/^(id|invoicenumber|number|cb|reference)$/i.test(ln)) {
        const t = all[k].textContent?.trim();
        if (t && !/^urn:/.test(t)) {
          p.invoiceNumber = t;
          break;
        }
      }
    }
  }
  return p;
}

// Broken exporters often still carry readable leaf elements
// (<CB>RE-100</CB> inside a document whose tags do not nest). Scrape every
// leaf pair once and guess the usual roles; when nothing invoice-like is
// found, the caller falls through to the honest error card.
function parseXmlLoose(text: string): ParsedInvoice | null {
  if (!/<[A-Za-z]/.test(text)) return null;
  const p: ParsedInvoice = { format: /crossindustryinvoice/i.test(text) ? "cii" : "ubl", lines: [] };
  const leaf = /<([A-Za-z][\w.:-]*)(?:\s[^<>]*?)?>([^<>]{1,400})<\/\1>/g;
  const found: { name: string; value: string }[] = [];
  let m: RegExpExecArray | null;
  while ((m = leaf.exec(text)) !== null) {
    const name = (m[1].replace(/:$/, "").split(":").pop() as string).trim();
    const value = m[2].trim();
    if (value && !/^urn:/.test(value)) found.push({ name, value });
    if (found.length > 500) break;
  }
  const pick = (re: RegExp): string | undefined => found.find((f) => re.test(f.name))?.value;
  p.invoiceNumber = pick(/^(id|invoicenumber|number|cb|reference|invoiceid|documentid)$/i);
  if (!p.invoiceNumber) return null;
  p.issueDate = normalizeIssueDate(pick(/^(issuedate|date|datetime|datetimestring|datedt)$/i));
  p.sellerName = pick(/^(name|sellername|partyname)$/i);
  p.sellerVatId = pick(/^(companyid|vatid|vatnumber)$/i);
  p.buyerName = pick(/^(buyername)$/i);
  p.lineNet = num(pick(/^(lineextensionamount|taxexclusiveamount|linetotalamount|taxbasistotalamount)$/i));
  p.vatAmount = num(pick(/^(taxamount|taxtotalamount)$/i));
  p.grandTotal = num(pick(/^(payableamount|duepayableamount|grandtotalamount)$/i));
  p.vatRate = num(pick(/^(percent|rateapplicablepercent)$/i));
  return p;
}

export function parseXmlText(text: string): ParsedInvoice {
  if (typeof DOMParser === "undefined") {
    // No DOM (tests, workers): the lenient scrape still reports odd exporters.
    const loose = parseXmlLoose(text);
    if (loose) return loose;
    throw new NotAnEInvoiceError();
  }
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.getElementsByTagName("parsererror").length === 0) {
    const root = doc.documentElement;
    if (!root) throw new NotAnEInvoiceError();
    const name = root.localName.toLowerCase();
    if (name === "crossindustryinvoice") return parseCii(doc);
    if (name === "invoice" || name === "creditnote") return parseUbl(doc);
    // Well-formed XML that is not an e-invoice: still scrape it leniently
    // so odd exporters get a report instead of a dead end.
    const loose = parseXmlLoose(text);
    if (loose) return loose;
    throw new NotAnEInvoiceError();
  }
  const loose = parseXmlLoose(text);
  if (loose) return loose;
  throw new NotAnEInvoiceError();
}

async function parsePdfBytes(bytes: Uint8Array): Promise<ParsedInvoice> {
  const raw = latin1Text(bytes);
  const re = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const start = m.index + m[0].length;
    const end = raw.indexOf("endstream", start);
    if (end < 0) continue;
    const dictFrom = Math.max(0, m.index - 400);
    const dict = raw.slice(dictFrom, m.index);
    const chunk = bytes.slice(start, end);
    // Every normal embedding: an unprefixed root or one written with a
    // prefix (rsm:CrossIndustryInvoice in ZUGFeRD / Factur-X).
    const rootRe = /<(?:[A-Za-z_][\w.-]*:)?(?:CrossIndustryInvoice|Invoice|CreditNote)[\s>/]/;
    let candidate: string | null = null;
    if (/FlateDecode/.test(dict)) {
      const inflated = await inflate(chunk);
      if (inflated) candidate = latin1Text(inflated);
    } else {
      candidate = raw.slice(start, end);
    }
    if (candidate && rootRe.test(candidate)) {
      return parseXmlText(candidate);
    }
  }
  throw new NotAnEInvoiceError();
}

export async function parseInvoiceFile(file: { name: string; bytes: Uint8Array }): Promise<ParsedInvoice> {
  const b = file.bytes;
  if (b.length >= 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) {
    return parsePdfBytes(b);
  }
  const text = new TextDecoder("utf-8", { fatal: false }).decode(b);
  return parseXmlText(text);
}
