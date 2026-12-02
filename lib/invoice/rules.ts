// EN 16931 rule report. The generator's rows for the XRechnung mandatory
// fields (xrechnungReport) are read from the XML it actually emitted, so a
// field missing from the file is a red row; the validator runs the same
// catalogue over a parsed foreign file and shows pass/fail per rule.
// Hints (Leitweg-ID, Kleinunternehmer note) are amber, never failures.

import { isoDateDe, moneyDe } from "./compute";
import type { ComputedInvoice, InvoiceInput, ParsedInvoice, RuleRow } from "./types";

export function missingFieldRows(input: InvoiceInput): RuleRow[] {
  const rows: RuleRow[] = [];
  const required: Array<[string, string, string | number | undefined]> = [
    ["BT-1", "Rechnungsnummer", input.invoiceNumber.trim()],
    ["BT-2", "Rechnungsdatum", input.invoiceDate.trim()],
    ["BT-27", "Verkäufername", input.sellerName.trim()],
    ["BT-31", "USt-IdNr. des Verkäufers", input.sellerVatId.trim()],
    ["BT-44", "Rechnungsempfänger", input.buyerName.trim()],
    ["BT-153", "Leistungsbeschreibung", input.item.description.trim()],
    ["BT-146", "Einheitspreis (netto)", input.item.unitPrice > 0 ? input.item.unitPrice : undefined],
  ];
  for (const [id, label, value] of required) {
    if (value === undefined || value === "") {
      rows.push({ id, ok: false, level: "rule", text: `${label} fehlt — bitte ausfüllen.` });
    }
  }
  if (Number.isNaN(input.item.quantity) || input.item.quantity <= 0) {
    rows.push({ id: "BT-129", ok: false, level: "rule", text: "Menge fehlt oder ist 0 — bitte ausfüllen." });
  }
  // XRechnung mandatory details (address, contact, BT-49, payment) do not
  // stop the run: the BR report below names each one that is missing.
  return rows;
}

function hasValue(v: string | undefined): boolean {
  return !!v && v.trim() !== "";
}

/** BR-DE-31: codes 30 (Überweisung) and 58 (SEPA-Lastschrift) need BT-84. */
export function needsPaymentAccount(code: string | undefined): boolean {
  return code === "30" || code === "58" || !code;
}

function section(xml: string, openTag: string): string {
  const a = xml.indexOf(openTag);
  if (a < 0) return "";
  const name = openTag.slice(1).replace(/[\s>].*$/, "");
  const b = xml.indexOf(`</${name}>`, a);
  return xml.slice(a, b < 0 ? undefined : b);
}

function el(sec: string, tag: string): string | null {
  const m = new RegExp(`<cbc:${tag}(?:\\s[^>]*)?>([^<]*)<`).exec(sec);
  return m && m[1].trim() ? m[1].trim() : null;
}

/** True when the element exists in the section, with or without text (e.g. EndpointID). */
function has(sec: string, tag: string): boolean {
  return new RegExp(`<cbc:${tag}[\\s>]`).test(sec);
}

/** The due date the file carries: BT-9, or Rechnungsdatum + 14 Tage when left empty. */
export function effectiveDueDate(inv: ComputedInvoice): string {
  const raw = (inv.input.dueDate ?? "").trim();
  const m = /^(.{1,2})\.(.{1,2})\.(\d{4})$/.exec(raw);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const d = new Date(`${inv.input.invoiceDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() + 14);
  return d.toISOString().slice(0, 10);
}

/**
 * The BR-DE rows of the generator report, read from the UBL the generator
 * actually emitted (not from the form): a field missing in the XML is a
 * red row with its BT/BR id and a readable reason.
 */
export function xrechnungReport(inv: ComputedInvoice, ubl: string): RuleRow[] {
  const rows: RuleRow[] = [];
  const push = (id: string, bt: string, ok: boolean, text: string) => {
    rows.push({ id, bt, ok, level: "rule", text });
  };
  const seller = section(ubl, "<cac:AccountingSupplierParty>");
  const buyer = section(ubl, "<cac:AccountingCustomerParty>");
  const means = section(ubl, "<cac:PaymentMeans>");
  const terms = section(ubl, "<cac:PaymentTerms>");
  const sa = section(seller, "<cac:PostalAddress>");
  const address: Array<[string, string]> = [
    ["StreetName", "BT-35"],
    ["CityName", "BT-37"],
    ["PostalZone", "BT-38"],
  ];
  const missingAddress = address.filter(([tag]) => !el(sa, tag)).map(([, bt]) => bt);
  const country = el(section(sa, "<cac:Country>"), "IdentificationCode");
  if (!country) missingAddress.push("BT-40");
  push(
    "BR-DE-2",
    "BT-35",
    missingAddress.length === 0,
    missingAddress.length === 0
      ? `Postanschrift des Verkäufers: ${el(sa, "StreetName")}, ${el(sa, "PostalZone")} ${el(sa, "CityName")}, ${country}`
      : `Postanschrift des Verkäufers unvollständig — ${missingAddress.join(", ")} fehlt${missingAddress.length > 1 ? "en" : ""}. KoSIT weist die Datei ab.`,
  );
  const sc = section(seller, "<cac:Contact>");
  const contact = [el(sc, "Name"), el(sc, "Telephone"), el(sc, "ElectronicMail")].filter(Boolean);
  push(
    "BR-DE-3",
    "BT-41",
    contact.length > 0,
    contact.length > 0
      ? `Kontakt des Verkäufers: ${contact.join(", ")}`
      : "Kontakt des Verkäufers fehlt (BT-41/42/43: Name, Telefon oder E-Mail). KoSIT weist die Datei ab.",
  );
  const ba = section(buyer, "<cac:PostalAddress>");
  const buyerAddress = ([
    ["StreetName", "BT-50"],
    ["CityName", "BT-52"],
    ["PostalZone", "BT-53"],
  ] as Array<[string, string]>).filter(([tag]) => el(ba, tag));
  push(
    "BR-DE-6",
    "BT-50",
    buyerAddress.length === 3,
    buyerAddress.length === 3
      ? `Postanschrift des Käufers: ${el(ba, "StreetName")}, ${el(ba, "PostalZone")} ${el(ba, "CityName")}`
      : "Postanschrift des Käufers fehlt oder unvollständig (BT-50, BT-52, BT-53) — für Behörden als XRechnung erforderlich.",
  );
  const ep = /<cbc:EndpointID\s+schemeID="([^"]*)"\s*>([^<]+)</.exec(buyer);
  const scheme = inv.input.buyerEndpointScheme?.trim();
  const epOk = !!ep && !!scheme && ep[1] === scheme;
  push(
    "BR-DE-6",
    "BT-49",
    epOk,
    epOk
      ? `Elektronische Adresse des Käufers: ${ep[2]} (Schema ${ep[1]})`
      : "Elektronische Adresse des Käufers (BT-49) fehlt oder trägt kein Schema (z. B. EM für E-Mail). KoSIT weist die Datei ab.",
  );
  const code = el(means, "PaymentMeansCode");
  const payId = el(means, "PaymentID");
  push(
    "BR-DE-31",
    "BT-81",
    !!code && !!payId,
    !!code && !!payId
      ? `Zahlungsart: Code ${code} — Zahlungsreferenz: „${payId}“ (BT-83)`
      : `Zahlungsart (BT-81) oder Zahlungsreferenz (BT-83) fehlt${code ? "" : " — Zahlungsart wählen"}. KoSIT weist die Datei ab.`,
  );
  const iban = el(section(means, "<cac:PayeeFinancialAccount>"), "ID");
  const ibanNeeded = needsPaymentAccount(inv.input.paymentMeans);
  push(
    "BR-DE-31",
    "BT-84",
    !ibanNeeded || !!iban,
    ibanNeeded && !iban
      ? "Bei Überweisung (30) oder SEPA-Lastschrift (58) fehlt die IBAN des Zahlungsempfängers. KoSIT weist die Datei ab."
      : iban
        ? `Konto des Zahlungsempfängers: ${iban}`
        : "Keine Kontoverbindung nötig (Zahlungsart ohne Kontoangabe).",
  );
  const due = el(means, "DueDateDate");
  const note = el(terms, "Note");
  push(
    "BR-DE-29",
    "BT-9",
    !!due || !!note,
    due
      ? `Fälligkeitsdatum: ${isoDateDe(due)}${(inv.input.dueDate ?? "").trim() ? "" : " (Rechnungsdatum + 14 Tage, da nicht angegeben)"}`
      : note
        ? `Zahlungsbedingungen: ${note}`
        : "Weder Fälligkeitsdatum (BT-9) noch Zahlungsbedingungen (BT-20) in der Datei. KoSIT weist die Datei ab.",
  );
  const termsOk = !!terms;
  if (termsOk) {
    push("BR-DE-29", "BT-20", !!note, note ? `Zahlungsbedingungen: ${note}` : "Zahlungsbedingungen-Element ohne Text (BT-20).");
  }
  return rows;
}

export function generatorReport(inv: ComputedInvoice, ubl?: string): RuleRow[] {
  const rows: RuleRow[] = [];
  const push = (id: string, bt: string | undefined, ok: boolean, text: string, level: RuleRow["level"] = "rule") => {
    rows.push({ id, bt, ok, level, text });
  };
  const i = inv.input;
  push("BT-24", undefined, true, "XRechnung 3.0 (EN 16931) — Spezifikationskennung gesetzt.");
  push("BR-02", "BT-1", true, `Rechnungsnummer: ${i.invoiceNumber}`);
  push("BR-03", "BT-2", true, `Rechnungsdatum: ${isoDateDe(i.invoiceDate)}`);
  push("BR-04", "BT-3", true, "Rechnungsart: 380 (Schlussrechnung).");
  push("BR-05", "BT-5", true, "Währung: EUR.");
  push("BR-06", "BT-27", true, `Verkäufer: ${i.sellerName}`);
  push("BR-CO-9", "BT-31", true, `USt-IdNr. des Verkäufers: ${i.sellerVatId}`);
  push("BR-08", "BT-44", true, `Rechnungsempfänger: ${i.buyerName}`);
  push("BR-16", "BG-25", true, "Rechnungsposition vorhanden.");
  push("BR-21", "BT-153", true, `Leistungsbeschreibung: ${i.item.description}`);
  push("BR-22", "BT-129", true, `Menge: ${i.item.quantity}`);
  push("BR-23", "BT-146", true, `Einheitspreis (netto): ${moneyDe(i.item.unitPrice)} €`);
  push("BR-25", "BT-131", true, `Positionsnettobetrag: ${moneyDe(inv.lineNet)} € (${i.item.quantity} × ${moneyDe(i.item.unitPrice)} €)`);
  push("BR-CO-10", "BT-106", true, `Summe der Positionsnettobeträge: ${moneyDe(inv.lineNet)} €`);
  if (inv.vatAmount > 0) {
    push("BR-CO-13", "BT-109", true, `Steuergrundgesamtbetrag: ${moneyDe(inv.lineNet)} €`);
    push("BR-CO-17", "BG-23", true, `Umsatzsteuer ${i.vatRate} % auf ${moneyDe(inv.lineNet)} €: ${moneyDe(inv.vatAmount)} €`);
    push("BR-CO-15", "BT-112", true, `Gesamtbetrag (brutto): ${moneyDe(inv.grandTotal)} €`);
  } else {
    push("BR-CO-13", "BT-109", true, `Steuergrundgesamtbetrag: ${moneyDe(inv.lineNet)} €`);
    push("BR-CO-17", "BG-23", true, `Keine Umsatzsteuer (Steuerkategorie E): ${inv.exemptionReason}`);
    push("BR-CO-15", "BT-112", true, `Gesamtbetrag (brutto): ${moneyDe(inv.grandTotal)} €`);
  }
  push(
    "BT-121",
    undefined,
    true,
    i.kleinunternehmer
      ? "Kleinunternehmer gemäß § 19 UStG — keine Umsatzsteuer ausgewiesen."
      : "Regelbesteuerung — Umsatzsteuer ausgewiesen.",
    "hint",
  );
  if (i.leitwegId && i.leitwegId.trim()) {
    push("BT-10", undefined, true, `Leitweg-ID: ${i.leitwegId.trim()}`, "hint");
  } else {
    push("BT-10", undefined, false, "Leitweg-ID fehlt — für Behörden (XRechnung) erforderlich.", "hint");
  }
  if (ubl !== undefined) rows.push(...xrechnungReport(inv, ubl));
  return rows;
}

export function validatorReport(p: ParsedInvoice): RuleRow[] {
  const rows: RuleRow[] = [];
  const push = (id: string, bt: string | undefined, ok: boolean, text: string, level: RuleRow["level"] = "rule") => {
    rows.push({ id, bt, ok, level, text });
  };
  push(
    "BR-02",
    "BT-1",
    Boolean(p.invoiceNumber),
    p.invoiceNumber ? `Rechnungsnummer: ${p.invoiceNumber}` : "Rechnungsnummer (BT-1) fehlt.",
  );
  push(
    "BR-03",
    "BT-2",
    Boolean(p.issueDate),
    p.issueDate ? `Rechnungsdatum: ${p.issueDate}` : "Rechnungsdatum (BT-2) fehlt.",
  );
  push("BR-06", "BT-27", Boolean(p.sellerName), p.sellerName ? `Verkäufer: ${p.sellerName}` : "Verkäufername (BT-27) fehlt.");
  push("BR-CO-9", "BT-31", Boolean(p.sellerVatId), p.sellerVatId ? `USt-IdNr. des Verkäufers: ${p.sellerVatId}` : "USt-IdNr. des Verkäufers (BT-31) fehlt.");
  push("BR-08", "BT-44", Boolean(p.buyerName), p.buyerName ? `Rechnungsempfänger: ${p.buyerName}` : "Rechnungsempfänger (BT-44) fehlt.");
  push(
    "BR-16",
    "BG-25",
    p.lines.length > 0,
    p.lines.length > 0 ? `${p.lines.length} Rechnungsposition(en) gefunden.` : "Keine Rechnungsposition (BG-25) gefunden.",
  );
  const line = p.lines[0];
  push(
    "BR-21",
    "BT-153",
    Boolean(line?.description),
    line?.description ? `Leistungsbeschreibung: ${line.description}` : "Leistungsbeschreibung (BT-153) fehlt.",
  );
  push(
    "BR-25",
    "BT-131",
    line?.lineNet !== undefined,
    line?.lineNet !== undefined ? `Positionsnettobetrag: ${moneyDe(line.lineNet)} €` : "Positionsnettobetrag (BT-131) fehlt.",
  );
  push(
    "BR-CO-10",
    "BT-106",
    p.lineNet !== undefined,
    p.lineNet !== undefined ? `Summe der Nettobeträge: ${moneyDe(p.lineNet)} €` : "Summe der Nettobeträge (BT-106) fehlt.",
  );
  push(
    "BR-CO-17",
    "BG-23",
    p.vatAmount !== undefined || p.vatRate !== undefined,
    p.vatAmount !== undefined
      ? `Umsatzsteuer: ${moneyDe(p.vatAmount)} €${p.vatRate !== undefined ? ` (${p.vatRate} %)` : ""}`
      : p.vatRate !== undefined
        ? `Umsatzsteuersatz: ${p.vatRate} %`
        : "Umsatzsteuer-Angaben fehlen.",
  );
  push(
    "BR-CO-15",
    "BT-112",
    p.grandTotal !== undefined,
    p.grandTotal !== undefined ? `Gesamtbetrag (brutto): ${moneyDe(p.grandTotal)} €` : "Gesamtbetrag (BT-112) fehlt.",
  );
  if (p.leitwegId) {
    push("BT-10", undefined, true, `Leitweg-ID: ${p.leitwegId}`, "hint");
  } else {
    push("BT-10", undefined, false, "Leitweg-ID (BT-10) nicht angegeben — bei Behörden erforderlich.", "hint");
  }
  return rows;
}
