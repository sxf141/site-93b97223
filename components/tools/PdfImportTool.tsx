"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import examplePdf from "@/lib/example-invoice.json";
import { trackEvent } from "@/lib/analytics";
import { extractInvoiceFields, readPdfLocally } from "@/lib/pdf-local";

const DRAFT_KEY = "erech-invoice-draft";
const MAX_BYTES = 5 * 1024 * 1024;
// The paid reading channel succeeding is a paid use: report it once per page.
let paidUseReported = false;

type Staged = Record<string, string>;

function str(v: unknown): string {
  if (typeof v === "string") return v;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return "";
}

function kb(size: number): string {
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

function Fld({
  label,
  bt,
  children,
}: {
  label: string;
  bt?: string;
  children: ReactNode;
}) {
  return (
    <label className="fld">
      <span className="fld-label-row">
        <span className="fld-label">{label}</span>
        {bt ? <span className="bt-note">{bt}</span> : null}
      </span>
      {children}
    </label>
  );
}

// The paywall card at the free-limit moment. It carries the data-shipsite
// marks; the one funnel delegate (lib/analytics.ts) reports paywall_shown
// and cta_click from them — never a hand-coded event here. While sales are
// paused (publicSalesAllowed false) it keeps the quiet pricing links.
function ScanLimitPrompt({ t, comingSoon, salesOn }: { t: UiStrings; comingSoon: boolean; salesOn: boolean }) {
  return (
    <div
      className="result-in"
      role="status"
      data-tool-output
      data-shipsite-paywall
      data-shipsite-moment="limit"
      data-shipsite-offer="pro"
    >
      <h3 className="result-title">{salesOn ? t.payOfferHeadline : "Scan-Erkennung mit Pro"}</h3>
      <p>
        Die kostenlose Version liest Text-PDFs. Für diesen Scan brauchen Sie die automatische
        Texterkennung von Pro: 20 KI-PDF-Importe im Monat, 10 PDFs im Batch, 200 Rechnungen im
        Cloud-Archiv. {comingSoon ? "Pro ist demnächst verfügbar." : null}
      </p>
      {salesOn ? (
        <div className="tool-actions offer-block">
          <a
            className="btn btn-primary btn-block"
            href="/api/pay/checkout?plan=pro"
            data-product="pro"
            data-shipsite-cta
            data-shipsite-moment="limit"
            data-shipsite-offer="pro"
          >
            {t.payProCta}
          </a>
          <p className="offer-terms">{t.payCancelAnytime}</p>
        </div>
      ) : (
        <div className="error-actions">
          <a className="quiet-link" href="/">{t.piToManual}</a>
          <a className="quiet-link" href="/pricing/">Pro-Leistungen ansehen</a>
        </div>
      )}
    </div>
  );
}

export function PdfImportTool({ t, scanEnabled = false }: { t: UiStrings; scanEnabled?: boolean }) {
  const [scanGate, setScanGate] = useState(false);
  const attempt = useRef(0);
  const [consent, setConsent] = useState(false);
  const [consentErr, setConsentErr] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileMeta, setFileMeta] = useState<{ name: string; size: number } | null>(null);
  const [fileErr, setFileErr] = useState(false);
  const [phase, setPhase] = useState<"idle" | "working" | "done" | "error">("idle");
  const [stage, setStage] = useState<"upload" | "read" | "check">("upload");
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [actions, setActions] = useState<"none" | "retry" | "manual" | "both">("none");
  const [staged, setStaged] = useState<Staged | null>(null);
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/pdf-import/usage")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (
          j &&
          typeof j === "object" &&
          typeof (j as Record<string, unknown>).used === "number" &&
          typeof (j as Record<string, unknown>).limit === "number"
        ) {
          setUsage({
            used: (j as Record<string, number>).used,
            limit: (j as Record<string, number>).limit,
          });
        }
      })
      .catch(() => {
        /* usage endpoint not reachable — no line shown */
      });
  }, []);

  function onPick(f: File) {
    attempt.current++;
    setScanGate(false);
    setFile(f);
    setFileMeta({ name: f.name, size: f.size });
    setFileErr(false);
    setErrMsg(null);
    setPhase("idle");
    setStaged(null);
    setConsentErr(false);
    setActions("none");
  }

  // The site's own sample invoice (public/beispiele/rechnung.pdf): a real
  // one-page PDF invoice, free to use, made for this tool.
  function loadExample() {
    const bytes = Uint8Array.from(atob(examplePdf), (c) => c.charCodeAt(0));
    onPick(new File([bytes], "rechnung.pdf", { type: "application/pdf" }));
  }

  function fail(msg: string, at: "upload" | "read" | "check", acts: "none" | "retry" | "manual" | "both") {
    setStage(at);
    setPhase("error");
    setErrMsg(msg);
    setActions(acts);
  }

  function applyFields(fields: Record<string, unknown>) {
    const vatRaw = str(fields.vatRate).replace(/[^\d]/g, "");
    const next: Staged = {
      invoiceNumber: str(fields.invoiceNumber),
      invoiceDate: str(fields.invoiceDate),
      sellerName: str(fields.sellerName),
      sellerVatId: str(fields.sellerVatId),
      buyerName: str(fields.buyerName),
      leitwegId: str(fields.leitwegId),
      description: str(fields.itemDescription),
      quantity: str(fields.itemQuantity),
      unitPrice: str(fields.itemUnitPrice),
      vatRate: vatRaw === "19" || vatRaw === "7" || vatRaw === "0" ? vatRaw : "19",
      klein: fields.kleinunternehmer === true ? "yes" : "no",
    };
    setStaged(next);
    setStage("check");
    setPhase("done");
    trackEvent("result", { tool: "pdf-import" });
    trackEvent("task_complete", { tool: "pdf-import" });
  }

  // The free path reads a text PDF in this browser (pdf.js); nothing leaves
  // the device. Only a scan (no text layer) goes to the Pro reading channel,
  // and only with the visitor's consent.
  async function run() {
    const id = ++attempt.current;
    setScanGate(false);
    setStaged(null);
    setFileErr(false);
    setConsentErr(false);
    setErrMsg(null);
    setActions("none");
    if (!file) {
      setFileErr(true);
      setErrMsg(t.piMissingFile);
      setPhase("error");
      return;
    }
    if (file.size > MAX_BYTES) {
      setFileErr(true);
      setErrMsg(t.piBadFile);
      setPhase("error");
      return;
    }
    setPhase("working");
    setStage("upload");
    trackEvent("tool_start", { tool: "pdf-import" });
    trackEvent("task_start", { tool: "pdf-import" });
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch {
      fail(t.piRequestFailed, "upload", "both");
      return;
    }
    setStage("read");
    await new Promise((r) => setTimeout(r, 200));
    const head = String.fromCharCode(...bytes.slice(0, 5));
    if (head !== "%PDF-") {
      fail(t.piNotPdf, "read", "both");
      return;
    }
    const local = await readPdfLocally(bytes);
    if (id !== attempt.current) return;
    if (local.kind === "text") {
      applyFields(extractInvoiceFields(local.text) as unknown as Record<string, unknown>);
      return;
    }
    if (local.kind === "unreadable") {
      fail(t.piUnreadable, "read", "both");
      return;
    }
    if (!scanEnabled) {
      setScanGate(true);
      fail(t.piGateSoon, "read", "manual");
      return;
    }
    if (!consent) {
      // A scan needs the Pro reading channel, which uploads the file: ask
      // for the visitor's consent instead of importing silently.
      setConsentErr(true);
      fail(t.piNoText, "read", "both");
      return;
    }
    // With consent the Pro channel is tried; while Pro is not released it
    // answers with the honest gate note.
    const fd = new FormData();
    fd.append("file", file);
    fd.append("consent", "true");
    let res: Response;
    try {
      res = await fetch("/api/pdf-import", {
        method: "POST",
        body: fd,
        credentials: "same-origin",
      });
    } catch {
      fail(t.piRequestFailed, "upload", "both");
      return;
    }
    const body = (await res.json().catch(() => null)) as { error?: string; fields?: unknown } | null;
    if (id !== attempt.current) return;
    if (res.status === 402 && body?.error === "plan_required") setScanGate(true);
    if (res.status === 401 || res.status === 403) {
      fail(t.piGateSoon, "read", "manual");
      return;
    }
    if (res.status === 402 && body?.error !== "plan_required") {
      // Free monthly quota hit: the paywall moment sits with the error.
      setScanGate(true);
      fail(t.piLimitReached, "upload", "manual");
      return;
    }
    if (res.status === 503) {
      fail(t.piKeyMissing, "read", "manual");
      return;
    }
    if (res.status === 402) {
      fail(t.piGateSoon, "read", "manual");
      return;
    }
    if (!res.ok) {
      fail(
        body?.error === "not_a_pdf" ? t.piNotPdf : body?.error === "consent_required" ? t.piConsentRequired : t.piRequestFailed,
        "read",
        "both",
      );
      return;
    }
    const fields = body && typeof body.fields === "object" && body.fields !== null
      ? (body.fields as Record<string, unknown>)
      : null;
    if (!fields) {
      fail(t.piRequestFailed, "read", "both");
      return;
    }
    if (!paidUseReported) {
      // Once per buyer, not once per page load: the flag survives a reload
      // on this device.
      try {
        if (localStorage.getItem("shipsite_paid_use") === "1") {
          paidUseReported = true;
        } else {
          localStorage.setItem("shipsite_paid_use", "1");
        }
      } catch {
        /* storage unavailable — report once for this page load */
      }
    }
    if (!paidUseReported) {
      paidUseReported = true;
      trackEvent("first_paid_use", { plan_id: "pro" });
    }
    applyFields(fields);
  }

  function stageClass(key: "upload" | "read" | "check"): string {
    if (phase === "done") return "stage done";
    if (phase === "working" || phase === "error") {
      const order = ["upload", "read", "check"];
      const idx = order.indexOf(stage);
      const own = order.indexOf(key);
      if (own < idx) return "stage done";
      if (own === idx) return phase === "error" ? "stage failed" : "stage current";
      return "stage";
    }
    return "stage";
  }

  return (
    <section
      className="tool-card pdfimport-card"
      data-tool="pdf-import"
      data-capability="pdf-import"
      data-operation="extract"
      data-state={phase === "done" && staged ? "success" : phase}
      aria-label={t.piLabel}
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
          className="file-native-input"
          accept="application/pdf"
          id="pdf"
          data-tool-input="pdf"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onPick(f);
          }}
        />
        <span className="dz-title">{t.piDropTitle}</span>
        <span className="dz-hint">{t.piDropHint}</span>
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
          className="btn btn-primary"
          data-tool-primary
          data-primary="true"
          data-jtbd-action
          aria-disabled={!file || phase === "working" ? true : undefined}
          onClick={() => void run()}
        >
          {phase === "working" ? t.workingLabel : t.piPrimary}
        </button>
      </div>
      <p className="example-row">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          data-shipsite-example="true"
          onClick={() => void loadExample()}
        >
          {t.piExample}
        </button>
        <span className="example-note">{t.piExampleNote}</span>
      </p>
      <p className="example-credit" data-shipsite-example-credit>
        {t.piExampleCredit}
      </p>
      <label className="chk-row">
        <input
          type="checkbox"
          className="chk"
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            if (consentErr) setConsentErr(false);
          }}
          data-tool-input="consent"
        />
        <span className="chk-label">{t.piConsent}</span>
      </label>
      {consentErr ? <p className="fld-err">{t.piConsentRequired}</p> : null}
      {fileErr ? <p className="fld-err">{t.piMissingFile}</p> : null}
      <ol className="stage-strip" aria-hidden="false">
        <li className={stageClass("upload")}>
          <span className="stage-dot" aria-hidden="true" />
          {t.piStageUpload}
        </li>
        <li className={stageClass("read")}>
          <span className="stage-dot" aria-hidden="true" />
          {t.piStageRead}
        </li>
        <li className={stageClass("check")}>
          <span className="stage-dot" aria-hidden="true" />
          {t.piStageCheck}
        </li>
      </ol>
      {usage ? (
        <p className="usage-line">
          {t.piUsage}: {usage.used} / {usage.limit}
        </p>
      ) : null}
      {phase === "error" && scanGate ? (
        <div className="tool-output"><ScanLimitPrompt t={t} comingSoon={!scanEnabled} salesOn={scanEnabled} /></div>
      ) : phase === "error" && errMsg ? (
        <div className="tool-output">
          <div className="error-card" role="alert" data-tool-output>
            <p>{errMsg}</p>
            <div className="error-actions">
              {actions === "retry" || actions === "both" ? (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => void run()}>
                  {t.piRetry}
                </button>
              ) : null}
              {actions === "manual" || actions === "both" ? (
                <a className="quiet-link" href="/">
                  {t.piToManual}
                </a>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
      {phase === "done" && staged ? (
        <div className="tool-output">
          <div className="result-in" data-tool-output>
            <div className="result-head">
              <h3 className="result-title">{t.piStagedTitle}</h3>
            </div>
            <p className="tool-hint">{t.piStagedHint}</p>
            <div className="tool-grid">
              <Fld label={t.fldInvoiceNumber} bt="BT-1">
                <input
                  className="field"
                  data-tool-input="staged-invoice-number"
                  value={staged.invoiceNumber}
                  onChange={(e) => setStaged({ ...staged, invoiceNumber: e.target.value })}
                />
              </Fld>
              <Fld label={t.fldInvoiceDate} bt="BT-2">
                <input
                  className="field"
                  data-tool-input="staged-invoice-date"
                  value={staged.invoiceDate}
                  onChange={(e) => setStaged({ ...staged, invoiceDate: e.target.value })}
                />
              </Fld>
              <Fld label={t.fldSellerName} bt="BT-27">
                <input
                  className="field"
                  data-tool-input="staged-seller-name"
                  value={staged.sellerName}
                  onChange={(e) => setStaged({ ...staged, sellerName: e.target.value })}
                />
              </Fld>
              <Fld label={t.fldSellerVatId} bt="BT-31">
                <input
                  className="field"
                  data-tool-input="staged-seller-vat-id"
                  value={staged.sellerVatId}
                  onChange={(e) => setStaged({ ...staged, sellerVatId: e.target.value })}
                />
              </Fld>
              <Fld label={t.fldBuyerName} bt="BT-44">
                <input
                  className="field"
                  data-tool-input="staged-buyer-name"
                  value={staged.buyerName}
                  onChange={(e) => setStaged({ ...staged, buyerName: e.target.value })}
                />
              </Fld>
              <Fld label={t.fldItemDescription} bt="BT-153">
                <input
                  className="field"
                  data-tool-input="staged-item-description"
                  value={staged.description}
                  onChange={(e) => setStaged({ ...staged, description: e.target.value })}
                />
              </Fld>
              <Fld label={t.fldItemQuantity} bt="BT-129">
                <input
                  className="field"
                  data-tool-input="staged-item-quantity"
                  value={staged.quantity}
                  onChange={(e) => setStaged({ ...staged, quantity: e.target.value })}
                />
              </Fld>
              <Fld label={t.fldItemUnitPrice} bt="BT-146">
                <input
                  className="field"
                  data-tool-input="staged-item-unit-price"
                  value={staged.unitPrice}
                  onChange={(e) => setStaged({ ...staged, unitPrice: e.target.value })}
                />
              </Fld>
            </div>
            <div className="tool-actions">
              <a
                className="btn btn-primary"
                href="/"
                onClick={() => {
                  try {
                    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(staged));
                  } catch {
                    /* storage unavailable — navigation still works */
                  }
                }}
              >
                {t.piThenGenerate}
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
