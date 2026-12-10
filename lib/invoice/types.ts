// Shared types for the invoice engine (client and server).

/** Address of the seller or buyer (EN 16931 BG-6 / BG-8). */
export type PartyAddress = {
  street?: string; // BT-35 / BT-50
  postcode?: string; // BT-38 / BT-53
  city?: string; // BT-37 / BT-52
  country?: string; // BT-40 / BT-54 (ISO 3166-1 alpha-2)
};

export type InvoiceInput = {
  invoiceNumber: string;
  invoiceDate: string; // ISO "YYYY-MM-DD"
  sellerName: string;
  sellerVatId: string; // BT-31
  sellerAddress?: PartyAddress;
  sellerContact?: { name?: string; phone?: string; email?: string }; // BT-41/42/43
  buyerName: string; // BT-44
  buyerAddress?: PartyAddress;
  buyerEndpoint?: string; // BT-49 electronic address
  buyerEndpointScheme?: string; // BT-49 scheme (EM, 99, ...)
  leitwegId?: string; // BT-10 buyer reference (Leitweg-ID)
  kleinunternehmer: boolean; // § 19 UStG
  vatRate: number; // 19 | 7 | 0
  item: { description: string; quantity: number; unitPrice: number };
  paymentMeans?: string; // BT-81 (UNECE 4461 code)
  paymentReference?: string; // BT-83
  paymentIban?: string; // BT-84
  dueDate?: string; // BT-9 ISO date
  paymentTerms?: string; // BT-20
};

export type ComputedInvoice = {
  input: InvoiceInput;
  lineNet: number;
  vatAmount: number;
  grandTotal: number;
  taxCategory: "S" | "E" | "Z";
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
