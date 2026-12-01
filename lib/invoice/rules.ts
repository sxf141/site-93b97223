// EN 16931 rule report. The generator shows every row green (the file it
// builds satisfies each rule by construction); the validator runs the same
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
  return rows;
}

export function generatorReport(inv: ComputedInvoice): RuleRow[] {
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
