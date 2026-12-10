// XRechnung XML writers: UBL 2.1 and UN/CEFACT CII (D16B). Both carry the
// same computed totals, parties and payment data so the report, the XML files
// and the ZUGFeRD PDF never disagree.

import { effectiveDueDate } from "./rules";
import { money } from "./compute";
import type { ComputedInvoice, PartyAddress } from "./types";

export function escapeXml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === '"' ? "&quot;" : "&apos;",
  );
}

const GUIDELINE = "urn:cen.eu:en16931:2017#compliant#urn:xoev-de:kosit:standard:xrechnung_3.0";

const clean = (s?: string): string => (s ?? "").trim();

/** An optional element: emitted only with a non-empty value. */
function el(tag: string, value?: string, attr = ""): string {
  const v = clean(value);
  return v ? `\n    <${tag}${attr ? " " + attr : ""}>${escapeXml(v)}</${tag}>` : "";
}

function ublAddress(a: PartyAddress | undefined, indent: string): string {
  const country = clean(a?.country) || "DE";
  const line = (tag: string, v?: string) => (clean(v) ? `\n${indent}<cbc:${tag}>${escapeXml(clean(v))}</cbc:${tag}>` : "");
  return `<cac:PostalAddress>${line("StreetName", a?.street)}${line("CityName", a?.city)}${line("PostalZone", a?.postcode)}
${indent}  <cac:Country><cbc:IdentificationCode>${escapeXml(country)}</cbc:IdentificationCode></cac:Country>
${indent}</cac:PostalAddress>`;
}

export function buildUbl(inv: ComputedInvoice): string {
  const i = inv.input;
  const leitweg = i.leitwegId?.trim() ?? "";
  const buyerRef = leitweg ? `\n  <cbc:BuyerReference>${escapeXml(leitweg)}</cbc:BuyerReference>` : "";
  const cat = inv.taxCategory;
  const vatBreakdown =
    cat !== "E"
      ? `
  <cac:TaxSubtotal>
    <cbc:TaxableAmount currencyID="EUR">${money(inv.lineNet)}</cbc:TaxableAmount>
    <cbc:TaxAmount currencyID="EUR">${money(inv.vatAmount)}</cbc:TaxAmount>
    <cac:TaxCategory>
      <cbc:ID>${cat}</cbc:ID>
      <cbc:Percent>${i.vatRate.toFixed(2)}</cbc:Percent>
      <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
    </cac:TaxCategory>
  </cac:TaxSubtotal>`
      : `
  <cac:TaxSubtotal>
    <cbc:TaxableAmount currencyID="EUR">${money(inv.lineNet)}</cbc:TaxableAmount>
    <cbc:TaxAmount currencyID="EUR">0.00</cbc:TaxAmount>
    <cac:TaxCategory>
      <cbc:ID>E</cbc:ID>
      <cbc:Percent>0.00</cbc:Percent>
      <cbc:TaxExemptionReason>${escapeXml(inv.exemptionReason ?? "")}</cbc:TaxExemptionReason>
      <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
    </cac:TaxCategory>
  </cac:TaxSubtotal>`;
  const itemTax =
    cat !== "E"
      ? `
        <cac:ClassifiedTaxCategory>
          <cbc:ID>${cat}</cbc:ID>
          <cbc:Percent>${i.vatRate.toFixed(2)}</cbc:Percent>
          <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
        </cac:ClassifiedTaxCategory>`
      : `
        <cac:ClassifiedTaxCategory>
          <cbc:ID>E</cbc:ID>
          <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
        </cac:ClassifiedTaxCategory>`;
  const c = i.sellerContact;
  const contact =
    clean(c?.name) || clean(c?.phone) || clean(c?.email)
      ? `<cac:Contact>${el("cbc:Name", c?.name)}${el("cbc:Telephone", c?.phone)}${el("cbc:ElectronicMail", c?.email)}
      </cac:Contact>`
      : "";
  const scheme = clean(i.buyerEndpointScheme) || "EM";
  const dueIso = effectiveDueDate(inv);
  const endpoint = clean(i.buyerEndpoint)
    ? `\n      <cbc:EndpointID schemeID="${escapeXml(scheme)}">${escapeXml(clean(i.buyerEndpoint))}</cbc:EndpointID>`
    : "";
  const meansCode = clean(i.paymentMeans) || (clean(i.paymentIban) ? "30" : "");
  const paymentMeans = meansCode
    ? `\n  <cac:PaymentMeans>\n    <cbc:PaymentMeansCode>${escapeXml(meansCode)}</cbc:PaymentMeansCode>` +
      el("cbc:PaymentID", clean(i.paymentReference) || clean(i.invoiceNumber)) +

      (clean(i.paymentIban)
        ? `\n    <cac:PayeeFinancialAccount><cbc:ID>${escapeXml(clean(i.paymentIban))}</cbc:ID></cac:PayeeFinancialAccount>`
        : "") +
      "\n  </cac:PaymentMeans>"
    : "";
  const paymentTerms = clean(i.paymentTerms)
    ? `\n  <cac:PaymentTerms><cbc:Note>${escapeXml(clean(i.paymentTerms))}</cbc:Note></cac:PaymentTerms>`
    : "";
  return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>${GUIDELINE}</cbc:CustomizationID>
  <cbc:ID>${escapeXml(i.invoiceNumber)}</cbc:ID>
  <cbc:IssueDate>${i.invoiceDate}</cbc:IssueDate>
  ${dueIso ? `<cbc:DueDate>${escapeXml(dueIso)}</cbc:DueDate>` : ""}
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>${buyerRef}
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PartyName><cbc:Name>${escapeXml(i.sellerName)}</cbc:Name></cac:PartyName>
      ${ublAddress(i.sellerAddress, "      ")}
      ${clean(i.sellerVatId) ? `<cac:PartyTaxScheme>
        <cbc:CompanyID>${escapeXml(i.sellerVatId)}</cbc:CompanyID>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:PartyTaxScheme>` : ""}
      <cac:PartyLegalEntity><cbc:RegistrationName>${escapeXml(i.sellerName)}</cbc:RegistrationName></cac:PartyLegalEntity>${contact}
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    <cac:Party>${endpoint}
      <cac:PartyName><cbc:Name>${escapeXml(i.buyerName)}</cbc:Name></cac:PartyName>
      ${ublAddress(i.buyerAddress, "      ")}
      <cac:PartyLegalEntity><cbc:RegistrationName>${escapeXml(i.buyerName)}</cbc:RegistrationName></cac:PartyLegalEntity>
    </cac:Party>
  </cac:AccountingCustomerParty>${paymentMeans}${paymentTerms}
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="EUR">${money(inv.vatAmount)}</cbc:TaxAmount>${vatBreakdown}
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="EUR">${money(inv.lineNet)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="EUR">${money(inv.lineNet)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="EUR">${money(inv.grandTotal)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="EUR">${money(inv.grandTotal)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
  <cac:InvoiceLine>
    <cbc:ID>1</cbc:ID>
    <cbc:InvoicedQuantity unitCode="H87">${String(i.item.quantity)}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="EUR">${money(inv.lineNet)}</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Name>${escapeXml(i.item.description)}</cbc:Name>${itemTax}
    </cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="EUR">${money(i.item.unitPrice)}</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>
</Invoice>
`;
}

function ciiAddress(a: PartyAddress | undefined): string {
  const country = clean(a?.country) || "DE";
  const line = (tag: string, v?: string) => (clean(v) ? `\n          <ram:${tag}>${escapeXml(clean(v))}</ram:${tag}>` : "");
  return `\n        <ram:PostalTradeAddress>${line("PostcodeCode", a?.postcode)}${line("LineOne", a?.street)}${line("CityName", a?.city)}
          <ram:CountryID>${escapeXml(country)}</ram:CountryID>
        </ram:PostalTradeAddress>`;
}

function ciiContact(c: InvoiceInputLike["sellerContact"]): string {
  if (!(clean(c?.name) || clean(c?.phone) || clean(c?.email))) return "";
  return `\n        <ram:DefinedTradeContact>${el("ram:PersonName", c?.name).replace(/\n    /, "\n          ")}${
    clean(c?.phone)
      ? `\n          <ram:TelephoneUniversalCommunication><ram:Number>${escapeXml(clean(c?.phone))}</ram:Number></ram:TelephoneUniversalCommunication>`
      : ""
  }${
    clean(c?.email)
      ? `\n          <ram:EmailURIUniversalCommunication><ram:URIID>${escapeXml(clean(c?.email))}</ram:URIID></ram:EmailURIUniversalCommunication>`
      : ""
  }
        </ram:DefinedTradeContact>`;
}

type InvoiceInputLike = ComputedInvoice["input"];

export function buildCii(inv: ComputedInvoice): string {
  const i = inv.input;
  const leitweg = i.leitwegId?.trim() ?? "";
  const cat = inv.taxCategory;
  const rate = cat !== "E" ? i.vatRate.toFixed(2) : "0.00";
  const headerTax =
    cat !== "E"
      ? `
      <ram:ApplicableTradeTax>
        <ram:CalculatedAmount>${money(inv.vatAmount)}</ram:CalculatedAmount>
        <ram:TypeCode>VAT</ram:TypeCode>
        <ram:BasisAmount>${money(inv.lineNet)}</ram:BasisAmount>
        <ram:CategoryCode>${cat}</ram:CategoryCode>
        <ram:RateApplicablePercent>${rate}</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>`
      : `
      <ram:ApplicableTradeTax>
        <ram:CalculatedAmount>0.00</ram:CalculatedAmount>
        <ram:TypeCode>VAT</ram:TypeCode>
        <ram:ExemptionReason>${escapeXml(inv.exemptionReason ?? "")}</ram:ExemptionReason>
        <ram:BasisAmount>${money(inv.lineNet)}</ram:BasisAmount>
        <ram:CategoryCode>E</ram:CategoryCode>
        <ram:RateApplicablePercent>0.00</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>`;
  const dateCompact = i.invoiceDate.replaceAll("-", "");
  const due = effectiveDueDate(inv).replaceAll("-", "");
  const scheme = clean(i.buyerEndpointScheme) || "EM";
  const buyerEndpoint = clean(i.buyerEndpoint)
    ? `\n        <ram:ID schemeID="${escapeXml(scheme)}">${escapeXml(clean(i.buyerEndpoint))}</ram:ID>`
    : "";
  const paymentTerms = clean(i.paymentTerms) || due
    ? `\n      <ram:SpecifiedTradePaymentTerms>${
        clean(i.paymentTerms) ? `\n        <ram:Description>${escapeXml(clean(i.paymentTerms))}</ram:Description>` : ""
      }${due ? `\n        <ram:DueDateDateTime><udt:DateTimeString format="102">${due}</udt:DateTimeString></ram:DueDateDateTime>` : ""}
      </ram:SpecifiedTradePaymentTerms>`
    : "";
  const meansCode = clean(i.paymentMeans) || (clean(i.paymentIban) ? "30" : "");
  const paymentMeans = meansCode
    ? `\n      <ram:SpecifiedTradeSettlementPaymentMeans>
        <ram:TypeCode>${escapeXml(meansCode)}</ram:TypeCode>` +
      el("ram:Information", clean(i.paymentReference) || clean(i.invoiceNumber)).replace(/\n    /, "\n        ") +
      (clean(i.paymentIban)
        ? `\n        <ram:PayeePartyCreditorFinancialAccount><ram:IBANID>${escapeXml(clean(i.paymentIban))}</ram:IBANID></ram:PayeePartyCreditorFinancialAccount>`
        : "") +
      "\n      </ram:SpecifiedTradeSettlementPaymentMeans>"
    : "";
  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100" xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>${GUIDELINE}</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${escapeXml(i.invoiceNumber)}</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime><udt:DateTimeString format="102">${dateCompact}</udt:DateTimeString></ram:IssueDateTime>
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument><ram:LineID>1</ram:LineID></ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct>
        <ram:Name>${escapeXml(i.item.description)}</ram:Name>
      </ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement>
        <ram:NetPriceProductTradePrice><ram:ChargeAmount>${money(i.item.unitPrice)}</ram:ChargeAmount></ram:NetPriceProductTradePrice>
      </ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery>
        <ram:BilledQuantity unitCode="H87">${String(i.item.quantity)}</ram:BilledQuantity>
      </ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:ApplicableTradeTax>
          <ram:TypeCode>VAT</ram:TypeCode>
          <ram:CategoryCode>${cat !== "E" ? cat : "E"}</ram:CategoryCode>
          <ram:RateApplicablePercent>${rate}</ram:RateApplicablePercent>
        </ram:ApplicableTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation>
          <ram:LineTotalAmount>${money(inv.lineNet)}</ram:LineTotalAmount>
        </ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>
    <ram:ApplicableHeaderTradeAgreement>
      ${leitweg ? `<ram:BuyerReference>${escapeXml(leitweg)}</ram:BuyerReference>` : ""}
      <ram:SellerTradeParty>
        <ram:Name>${escapeXml(i.sellerName)}</ram:Name>${ciiContact(i.sellerContact)}${ciiAddress(i.sellerAddress)}
        ${clean(i.sellerVatId) ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${escapeXml(i.sellerVatId)}</ram:ID></ram:SpecifiedTaxRegistration>` : ""}
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>${buyerEndpoint}
        <ram:Name>${escapeXml(i.buyerName)}</ram:Name>${ciiAddress(i.buyerAddress)}
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeDelivery/>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>${paymentMeans}${headerTax}${paymentTerms}
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${money(inv.lineNet)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${money(inv.lineNet)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="EUR">${money(inv.vatAmount)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${money(inv.grandTotal)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${money(inv.grandTotal)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>
`;
}
