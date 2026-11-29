// Shared types for the invoice engine (client and server).

export type InvoiceInput = {
  invoiceNumber: string;
  invoiceDate: string; // ISO "YYYY-MM-DD"
  sellerName: string;
  sellerVatId: string; // BT-31
  buyerName: string; // BT-44
  leitwegId?: string; // BT-10 buyer reference (Leitweg-ID)
  kleinunternehmer: boolean; // § 19 UStG
  vatRate: number; // 19 | 7 | 0
  item: { description: string; quantity: number; unitPrice: number };
};

export type ComputedInvoice = {
  input: InvoiceInput;
  lineNet: number;
  vatAmount: number;
  grandTotal: number;
  taxCategory: "S" | "E";
  exemptionReason?: string;
  currency: "EUR";
};

export type RuleRow = {
  id: string; // EN 16931 BR id or BT id for hints
  bt?: string;
  ok: boolean;
  level: "rule" | "hint";
  text: string;
};

export type ParsedLine = {
  description?: string;
  quantity?: number;
  unitPrice?: number;
  lineNet?: number;
};

export type ParsedInvoice = {
  format: "ubl" | "cii";
  invoiceNumber?: string;
  issueDate?: string;
  sellerName?: string;
  sellerVatId?: string;
  buyerName?: string;
  leitwegId?: string;
  lines: ParsedLine[];
  vatRate?: number;
  currency?: string;
  lineNet?: number;
  vatAmount?: number;
  grandTotal?: number;
};

export class NotAnEInvoiceError extends Error {
  constructor() {
    super("not-an-e-invoice");
    this.name = "NotAnEInvoiceError";
  }
}
