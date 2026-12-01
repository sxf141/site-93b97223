// XRechnung XML writers: UBL 2.1 and UN/CEFACT CII (D16B). Both carry the
// same computed totals so the report, the XML files and the ZUGFeRD PDF
// never disagree.

import { money } from "./compute";
import type { ComputedInvoice } from "./types";

export function escapeXml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === '"' ? "&quot;" : "&apos;",
  );
}

const GUIDELINE = "urn:cen.eu:en16931:2017#compliant#urn:xoev-de:kosit:standard:xrechnung_3.0";

export function buildUbl(inv: ComputedInvoice): string {
  const i = inv.input;
  const leitweg = i.leitwegId?.trim() ?? "";
  const buyerRef = leitweg ? `\n  <cbc:BuyerReference>${escapeXml(leitweg)}</cbc:BuyerReference>` : "";
  const cat = inv.taxCategory;
  const vatBreakdown =
    inv.vatAmount > 0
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
    inv.vatAmount > 0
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
  return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>${GUIDELINE}</cbc:CustomizationID>
  <cbc:ID>${escapeXml(i.invoiceNumber)}</cbc:ID>
  <cbc:IssueDate>${i.invoiceDate}</cbc:IssueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>${buyerRef}
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PartyName><cbc:Name>${escapeXml(i.sellerName)}</cbc:Name></cac:PartyName>
      <cac:PostalAddress>
        <cac:Country><cbc:IdentificationCode>DE</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>
      <cac:PartyTaxScheme>
        <cbc:CompanyID>${escapeXml(i.sellerVatId)}</cbc:CompanyID>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    <cac:Party>
      <cac:PartyName><cbc:Name>${escapeXml(i.buyerName)}</cbc:Name></cac:PartyName>
      <cac:PostalAddress>
        <cac:Country><cbc:IdentificationCode>DE</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>
    </cac:Party>
  </cac:AccountingCustomerParty>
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

export function buildCii(inv: ComputedInvoice): string {
  const i = inv.input;
  const leitweg = i.leitwegId?.trim() ?? "";
  const cat = inv.taxCategory;
  const rate = inv.vatAmount > 0 ? i.vatRate.toFixed(2) : "0.00";
  const headerTax =
    inv.vatAmount > 0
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
  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100" xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>${GUIDELINE}</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${escapeXml(i.invoiceNumber)}</ram:ID>
    <ram:IssueDateTime><udt:DateTimeString format="102">${dateCompact}</udt:DateTimeString></ram:IssueDateTime>
    <ram:TypeCode>380</ram:TypeCode>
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
          <ram:CategoryCode>${inv.vatAmount > 0 ? cat : "E"}</ram:CategoryCode>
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
        <ram:Name>${escapeXml(i.sellerName)}</ram:Name>
        <ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${escapeXml(i.sellerVatId)}</ram:ID></ram:SpecifiedTaxRegistration>
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <ram:Name>${escapeXml(i.buyerName)}</ram:Name>
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeDelivery/>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>${headerTax}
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
