// Totals and number/date formatting. All arithmetic is plain IEEE rounding
// of two decimal places — the same value is written into UBL, CII, the
// ZUGFeRD PDF and the report, so they cannot disagree.

import type { ComputedInvoice, InvoiceInput } from "./types";

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function money(n: number): string {
  return round2(n).toFixed(2);
}

export function moneyDe(n: number): string {
  return money(n).replace(".", ",");
}

export function isoDateDe(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

export function computeInvoice(input: InvoiceInput): ComputedInvoice {
  const lineNet = round2(input.item.quantity * input.item.unitPrice);
  const vatAmount = input.kleinunternehmer ? 0 : round2((lineNet * input.vatRate) / 100);
  const grandTotal = round2(lineNet + vatAmount);
  const taxCategory: ComputedInvoice["taxCategory"] =
    input.kleinunternehmer || input.vatRate <= 0 ? "E" : "S";
  const exemptionReason =
    taxCategory === "E"
      ? input.kleinunternehmer
        ? "Kleinunternehmer gemäß § 19 UStG — keine Umsatzsteuer ausgewiesen"
        : "Steuerfreie Ausfuhrlieferung gemäß § 4 Abs. 1 Nr. 1 a UStG"
      : undefined;
  return { input, lineNet, vatAmount, grandTotal, taxCategory, exemptionReason, currency: "EUR" };
}
