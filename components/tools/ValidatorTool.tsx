"use client";

import { useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import { parseInvoiceFile } from "@/lib/invoice/parse";
import { NotAnEInvoiceError } from "@/lib/invoice/types";
import { validatorReport } from "@/lib/invoice/rules";
import { moneyDe, isoDateDe } from "@/lib/invoice/compute";
import type { ParsedInvoice, RuleRow } from "@/lib/invoice/types";
import { ReportRows } from "./InvoiceResult";
import { trackEvent } from "@/lib/analytics";

function kb(size: number): string {
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

export function ValidatorTool({ t }: { t: UiStrings }) {
  const [pending, setPending] = useState<File | null>(null);
  const [fileMeta, setFileMeta] = useState<{ name: string; size: number } | null>(null);
  const [phase, setPhase] = useState<"idle" | "working" | "done" | "error">("idle");
  const [parsed, setParsed] = useState<ParsedInvoice | null>(null);
  const [report, setReport] = useState<RuleRow[]>([]);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function onPick(file: File) {
    setPending(file);
    setFileMeta({ name: file.name, size: file.size });
    setParsed(null);
    setReport([]);
    setErrMsg(null);
    setPhase("idle");
  }

  async function onRun() {
    await runFile(pending);
  }

  async function runFile(target: File | null) {
    if (!target) {
      setErrMsg(t.valNoFile);
      setPhase("error");
      return;
    }
    setPhase("working");
    setErrMsg(null);
    trackEvent("tool_start", { tool: "e-rechnung-validator" });
    trackEvent("task_start", { tool: "e-rechnung-validator" });
    try {
      const bytes = new Uint8Array(await target.arrayBuffer());
      const p = await parseInvoiceFile({ name: target.name, bytes });
      const rep = validatorReport(p);
      setParsed(p);
      setReport(rep);
      setPhase("done");
      trackEvent("result", { tool: "e-rechnung-validator" });
      trackEvent("task_complete", { tool: "e-rechnung-validator" });
    } catch (err) {
      setParsed(null);
      setReport([]);
      setErrMsg(
        err instanceof NotAnEInvoiceError
          ? t.valNotInvoice
          : err instanceof Error && err.message === "xml-broken"
            ? t.valXmlBroken
            : t.valReadError,
      );
      setPhase("error");
    }
  }

  async function onLoadExample() {
    trackEvent("tool_start", { tool: "e-rechnung-validator" });
    try {
      const res = await fetch("/beispiele/xrechnung-ubl.xml", { credentials: "same-origin" });
      if (!res.ok) throw new Error(String(res.status));
      const f = new File([await res.blob()], "xrechnung-ubl.xml", { type: "application/xml" });
      setPending(f);
      setFileMeta({ name: f.name, size: f.size });
      setPhase("idle");
      setErrMsg(null);
      if (inputRef.current) {
        const dt = new DataTransfer();
        dt.items.add(f);
        inputRef.current.files = dt.files;
      }
      await runFile(f);
    } catch {
      setPhase("error");
      setErrMsg(t.valReadError);
    }
  }

  const passed = report.filter((r) => r.ok).length;

  return (
    <section
      className="tool-card validator-card"
      data-tool="e-rechnung-validator"
      data-capability="e-rechnung-validator"
      data-operation="validate"
      data-state={phase === "done" ? "success" : phase === "error" ? "error" : phase}
      aria-label={t.valLabel}
    >
      <label
        className={`dropzone ${drag ? "drag" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files[0];
          if (f) onPick(f);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          accept=".xml,.pdf,application/xml,text/xml,application/pdf"
          id="file"
          data-tool-input="file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onPick(f);
            e.target.value = "";
          }}
        />
        <span className="dz-title">{t.valDropTitle}</span>
        <span className="dz-hint">{t.valDropHint}</span>
        <span className="btn btn-outline btn-sm" aria-hidden="true">
          {t.valChoose}
        </span>
        {fileMeta ? (
          <span className="dz-file">
            <span className="dz-name">{fileMeta.name}</span>
            <span className="dz-meta">{kb(fileMeta.size)}</span>
          </span>
        ) : null}
      </label>
      <div className="tool-actions">
        <button
          type="button"
          className="btn btn-outline"
          data-shipsite-example="true"
          onClick={() => void onLoadExample()}
        >
          {t.valExample}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          data-tool-primary
          data-primary="true"
          data-jtbd-action
          aria-disabled={!pending || phase === "working" ? true : undefined}
          onClick={() => void onRun()}
        >
          {phase === "working" ? t.workingLabel : t.valPrimary}
        </button>
      </div>
      <p className="example-credit" data-shipsite-example-credit>
        {t.valExampleCredit}
      </p>
      {phase === "error" && errMsg ? (
        <div className="tool-output">
          <div className="error-card" role="alert" data-tool-output>
            <p>{errMsg}</p>
            <div className="error-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => inputRef.current?.click()}
              >
                {t.valRetry}
              </button>
              <a className="quiet-link" href="/">
                {t.valToManual}
              </a>
            </div>
          </div>
        </div>
      ) : null}
      {phase === "done" && parsed ? (
        <div className="tool-output">
          <div className="result-in" data-tool-output>
            <div className="result-head">
              <h3 className="result-title">{t.valResultTitle}</h3>
              <span className="bt-note">{parsed.format.toUpperCase()}</span>
            </div>
            <p className="status-strip is-done">
              {passed} / {report.length} {t.valPassedCount}
            </p>
            <dl className="facts">
              {parsed.invoiceNumber ? (
                <div>
                  <dt>{t.factNumber}</dt>
                  <dd>{parsed.invoiceNumber}</dd>
                </div>
              ) : null}
              {parsed.issueDate ? (
                <div>
                  <dt>{t.fldInvoiceDate}</dt>
                  <dd>{isoDateDe(parsed.issueDate)}</dd>
                </div>
              ) : null}
              {parsed.sellerName ? (
                <div>
                  <dt>{t.fldSellerName}</dt>
                  <dd>{parsed.sellerName}</dd>
                </div>
              ) : null}
              {parsed.buyerName ? (
                <div>
                  <dt>{t.fldBuyerName}</dt>
                  <dd>{parsed.buyerName}</dd>
                </div>
              ) : null}
              {parsed.sellerVatId ? (
                <div>
                  <dt>{t.fldSellerVatId}</dt>
                  <dd>{parsed.sellerVatId}</dd>
                </div>
              ) : null}
              {typeof parsed.lineNet === "number" ? (
                <div>
                  <dt>{t.factNet}</dt>
                  <dd>{moneyDe(parsed.lineNet)} €</dd>
                </div>
              ) : null}
              {typeof parsed.vatAmount === "number" ? (
                <div>
                  <dt>{t.factVat}</dt>
                  <dd>{moneyDe(parsed.vatAmount)} €</dd>
                </div>
              ) : null}
              {typeof parsed.grandTotal === "number" ? (
                <div>
                  <dt>{t.factTotal}</dt>
                  <dd>{moneyDe(parsed.grandTotal)} €</dd>
                </div>
              ) : null}
            </dl>
            <ReportRows rows={report} t={t} />
          </div>
        </div>
      ) : null}
    </section>
  );
}
