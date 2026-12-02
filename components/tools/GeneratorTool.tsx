"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import type { ComputedInvoice, InvoiceInput, RuleRow } from "@/lib/invoice/types";
import { computeInvoice } from "@/lib/invoice/compute";
import { generatorReport, missingFieldRows } from "@/lib/invoice/rules";
import { buildUbl, buildCii } from "@/lib/invoice/xml";
import { buildZugferd } from "@/lib/invoice/zugferd";
import { InvoiceResult, ReportRows, type DownloadLink } from "./InvoiceResult";
import { PROFILE_EVENT, readProfile } from "./ProfileCard";
import { trackEvent } from "@/lib/analytics";

const DRAFT_KEY = "erech-invoice-draft";

type Form = {
  invoiceNumber: string;
  invoiceDate: string;
  sellerName: string;
  sellerVatId: string;
  buyerName: string;
  leitwegId: string;
  description: string;
  quantity: string;
  unitPrice: string;
  vatRate: string;
  klein: string;
};

const EMPTY: Form = {
  invoiceNumber: "",
  invoiceDate: "",
  sellerName: "",
  sellerVatId: "",
  buyerName: "",
  leitwegId: "",
  description: "",
  quantity: "",
  unitPrice: "",
  vatRate: "19",
  klein: "no",
};

export const EXAMPLE_FORM: Form = {
  invoiceNumber: "RE-2025-047",
  invoiceDate: new Date().toISOString().slice(0, 10),
  sellerName: "Musterbau GmbH",
  sellerVatId: "DE123456789",
  buyerName: "Beispielhandel GmbH",
  leitwegId: "991-01234-56",
  description: "Beratungsleistung",
  quantity: "1",
  unitPrice: "200",
  vatRate: "19",
  klein: "no",
};

function isoFrom(y: number, m: number, d: number): string | null {
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return dt.toISOString().slice(0, 10);
}

/** Accepts 29.11.2026 and 2026-11-29; returns ISO or null. */
function parseDateInput(raw: string): string | null {
  const s = raw.trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (m) return isoFrom(Number(m[1]), Number(m[2]), Number(m[3]));
  m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s);
  if (m) return isoFrom(Number(m[3]), Number(m[2]), Number(m[1]));
  return null;
}

function parseNum(raw: string): number | null {
  const s = raw.trim().replace(/\s+/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function draftToForm(d: Record<string, unknown>): Partial<Form> {
  const out: Partial<Form> = {};
  for (const key of Object.keys(EMPTY) as (keyof Form)[]) {
    const v = d[key];
    if (typeof v === "string") out[key] = v;
  }
  return out;
}

function Fld({
  label,
  bt,
  hint,
  children,
}: {
  label: string;
  bt?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="fld">
      <span className="fld-label-row">
        <span className="fld-label">{label}</span>
        {bt ? <span className="bt-note">{bt}</span> : null}
      </span>
      {children}
      {hint ? <span className="fld-hint">{hint}</span> : null}
    </label>
  );
}

export function GeneratorTool({ t }: { t: UiStrings }) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [phase, setPhase] = useState<"idle" | "done" | "error">("idle");
  const [problems, setProblems] = useState<RuleRow[]>([]);
  const [computed, setComputed] = useState<ComputedInvoice | null>(null);
  const [report, setReport] = useState<RuleRow[]>([]);
  const [downloads, setDownloads] = useState<DownloadLink[]>([]);
  const [draftInfo, setDraftInfo] = useState<string | null>(null);
  const [resetMsg, setResetMsg] = useState<string | null>(null);
  const urlsRef = useRef<string[] | null>(null);

  useEffect(() => {
    const profile = readProfile();
    if (profile) {
      setForm((f) => ({
        ...f,
        sellerName: f.sellerName || profile.company,
        sellerVatId: f.sellerVatId || profile.vatId,
      }));
    }
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(DRAFT_KEY);
    } catch {
      raw = null;
    }
    if (raw) {
      try {
        const draft = JSON.parse(raw) as Record<string, unknown>;
        window.localStorage.removeItem(DRAFT_KEY);
        setForm((f) => ({ ...f, ...draftToForm(draft) }));
        setDraftInfo(t.genDraftLoaded);
      } catch {
        /* corrupted draft ignored */
      }
    }
  }, [t]);

  useEffect(() => {
    function onProfile() {
      const profile = readProfile();
      if (!profile) return;
      setForm((f) => ({
        ...f,
        sellerName: f.sellerName || profile.company,
        sellerVatId: f.sellerVatId || profile.vatId,
      }));
    }
    window.addEventListener(PROFILE_EVENT, onProfile);
    return () => window.removeEventListener(PROFILE_EVENT, onProfile);
  }, []);

  function set(key: keyof Form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function onGenerate() {
    setResetMsg(null);
    const dateIso = parseDateInput(form.invoiceDate);
    const input: InvoiceInput = {
      invoiceNumber: form.invoiceNumber.trim(),
      invoiceDate: dateIso ?? "",
      sellerName: form.sellerName.trim(),
      sellerVatId: form.sellerVatId.trim(),
      buyerName: form.buyerName.trim(),
      leitwegId: form.leitwegId.trim() || undefined,
      kleinunternehmer: form.klein === "yes",
      vatRate: Number(form.vatRate),
      item: {
        description: form.description.trim(),
        quantity: parseNum(form.quantity) ?? NaN,
        unitPrice: parseNum(form.unitPrice) ?? NaN,
      },
    };
    const found: RuleRow[] = [];
    if (form.invoiceDate.trim() && !dateIso) {
      found.push({ id: "BT-2", ok: false, level: "rule", text: t.errBadDate });
    }
    if (form.unitPrice.trim() && parseNum(form.unitPrice) === null) {
      found.push({ id: "BT-146", ok: false, level: "rule", text: t.errBadPrice });
    }
    const missing = missingFieldRows(input);
    const all = [...found, ...missing];
    if (all.length > 0) {
      setProblems(all);
      setComputed(null);
      setDownloads([]);
      setPhase("error");
      trackEvent("task_error", { reason: "missing_fields" });
      return;
    }
    const c = computeInvoice(input);
    const ubl = buildUbl(c);
    const cii = buildCii(c);
    const pdf = buildZugferd(c);
    const safe =
      c.input.invoiceNumber.replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "") || "rechnung";
    if (urlsRef.current) {
      for (const u of urlsRef.current) URL.revokeObjectURL(u);
    }
    const urls = [
      URL.createObjectURL(new Blob([ubl], { type: "application/xml" })),
      URL.createObjectURL(new Blob([cii], { type: "application/xml" })),
      URL.createObjectURL(new Blob([pdf as BlobPart], { type: "application/pdf" })),
    ];
    urlsRef.current = urls;
    setDownloads([
      { href: urls[0], name: `${safe}-xrechnung-ubl.xml`, label: t.dlUbl },
      { href: urls[1], name: `${safe}-xrechnung-cii.xml`, label: t.dlCii },
      { href: urls[2], name: `${safe}-zugferd.pdf`, label: t.dlZugferd },
    ]);
    setComputed(c);
    setReport(generatorReport(c));
    setProblems([]);
    setPhase("done");
    trackEvent("tool_completed", { tool: "e-rechnung-generator" });
  }

  function onExample() {
    trackEvent("tool_started", { tool: "e-rechnung-generator" });
    setForm((f) => ({ ...EMPTY, ...draftToForm(EXAMPLE_FORM) }));
  }

  function onReset() {
    setForm(EMPTY);
    setComputed(null);
    setReport([]);
    setDownloads([]);
    setProblems([]);
    setPhase("idle");
    setDraftInfo(null);
    if (urlsRef.current) {
      for (const u of urlsRef.current) URL.revokeObjectURL(u);
      urlsRef.current = null;
    }
    setResetMsg(t.resetConfirmation);
  }

  return (
    <section
      className="tool-card generator-card gen-layout"
      data-tool="e-rechnung-generator"
      data-capability="e-rechnung-generator"
      data-operation="generate"
      data-state={phase === "done" ? "success" : phase === "error" ? "error" : phase}
      aria-label={t.genLabel}
    >
      {draftInfo ? <p className="status-strip is-done">{draftInfo}</p> : null}
      <form
        className="tool-grid gen-form"
        onSubmit={(e) => {
          e.preventDefault();
          onGenerate();
        }}
      >
        <Fld label={t.fldInvoiceNumber} bt="BT-1">
          <input
            className="field"
            data-tool-input="invoice-number"
            value={form.invoiceNumber}
            onChange={(e) => set("invoiceNumber", e.target.value)}
            autoComplete="off"
          />
        </Fld>
        <Fld label={t.fldInvoiceDate} bt="BT-2">
          <input
            className="field"
            data-tool-input="invoice-date"
            placeholder={t.phInvoiceDate}
            value={form.invoiceDate}
            onChange={(e) => set("invoiceDate", e.target.value)}
            inputMode="numeric"
            autoComplete="off"
          />
        </Fld>
        <Fld label={t.fldSellerName} bt="BT-27">
          <input
            className="field"
            data-tool-input="seller-name"
            value={form.sellerName}
            onChange={(e) => set("sellerName", e.target.value)}
            autoComplete="organization"
          />
        </Fld>
        <Fld label={t.fldSellerVatId} bt="BT-31">
          <input
            className="field"
            data-tool-input="seller-vat-id"
            value={form.sellerVatId}
            onChange={(e) => set("sellerVatId", e.target.value)}
            autoComplete="off"
          />
        </Fld>
        <Fld label={t.fldBuyerName} bt="BT-44">
          <input
            className="field"
            data-tool-input="buyer-name"
            value={form.buyerName}
            onChange={(e) => set("buyerName", e.target.value)}
          />
        </Fld>
        <Fld label={t.fldLeitwegId} bt="BT-10" hint={t.leitwegHint}>
          <input
            className="field"
            data-tool-input="leitweg-id"
            value={form.leitwegId}
            onChange={(e) => set("leitwegId", e.target.value)}
            autoComplete="off"
          />
        </Fld>
        <div className="tool-span2">
          <Fld label={t.fldItemDescription} bt="BT-153">
            <input
              className="field"
              data-tool-input="item-description"
              placeholder={t.phItemDescription}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </Fld>
        </div>
        <Fld label={t.fldItemQuantity} bt="BT-129">
          <input
            className="field"
            data-tool-input="item-quantity"
            placeholder={t.phItemQuantity}
            value={form.quantity}
            onChange={(e) => set("quantity", e.target.value)}
            inputMode="decimal"
            autoComplete="off"
          />
        </Fld>
        <Fld label={t.fldItemUnitPrice} bt="BT-146">
          <input
            className="field"
            data-tool-input="item-unit-price"
            placeholder={t.phItemUnitPrice}
            value={form.unitPrice}
            onChange={(e) => set("unitPrice", e.target.value)}
            inputMode="decimal"
            autoComplete="off"
          />
        </Fld>
        <Fld label={t.fldVatRate} bt="BT-152">
          <select
            className="field"
            data-tool-input="vat-rate"
            value={form.vatRate}
            onChange={(e) => set("vatRate", e.target.value)}
          >
            <option value="19">{t.vat19}</option>
            <option value="7">{t.vat7}</option>
            <option value="0">{t.vat0}</option>
          </select>
        </Fld>
        <Fld label={t.fldKleinunternehmer} bt="BT-121">
          <select
            className="field"
            data-tool-input="kleinunternehmer"
            value={form.klein}
            onChange={(e) => set("klein", e.target.value)}
          >
            <option value="no">{t.kleinNo}</option>
            <option value="yes">{t.kleinYes}</option>
          </select>
        </Fld>
        <div className="tool-actions tool-span2">
          <button
            type="button"
            className="btn btn-outline"
            data-shipsite-example="true"
            onClick={onExample}
          >
            {t.genExample}
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            data-tool-primary
            data-primary="true"
            data-jtbd-action
          >
            {t.genPrimary}
          </button>
          <p className="example-credit" data-shipsite-example-credit>
            {t.genExampleCredit}
          </p>
          <button type="button" className="quiet-link" onClick={onReset}>
            {t.genReset}
          </button>
        </div>
      </form>
      <div className="gen-result">
{resetMsg ? <p className="tool-hint" role="status">{resetMsg}</p> : null}
      {phase === "error" ? (
        <div className="tool-output">
          <div className="error-card" role="alert" data-tool-output>
            <ReportRows rows={problems} t={t} />
          </div>
        </div>
      ) : null}
      {phase === "done" && computed ? (
        <InvoiceResult
          t={t}
          computed={computed}
          report={report}
          downloads={downloads}
          invoiceNumber={form.invoiceNumber.trim()}
          invoiceDate={parseDateInput(form.invoiceDate) ?? form.invoiceDate}
          leitwegId={form.leitwegId.trim() || undefined}
          onDownload={(format) => {
            trackEvent("file_downloaded", { tool: "e-rechnung-generator", format });
            trackEvent("tool_job", { outcome: "success", next: "download", fmt: format });
          }}
        />
      ) : null}
      </div>
    </section>
  );
}
