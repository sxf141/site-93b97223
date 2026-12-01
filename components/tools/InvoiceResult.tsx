"use client";

import type { ComputedInvoice, RuleRow } from "@/lib/invoice/types";
import { moneyDe, isoDateDe } from "@/lib/invoice/compute";
import type { UiStrings } from "@/lib/ui-strings";

export type DownloadLink = { href: string; name: string; label: string };

/** The EN 16931 rule report: one row per rule, BR id + BT field + verdict chip. */
export function ReportRows({ rows, t }: { rows: RuleRow[]; t: UiStrings }) {
  return (
    <ol className="report">
      {rows.map((row, i) => (
        <li
          key={`${row.id}-${i}`}
          className={`report-row ${row.ok ? "ok" : row.level === "hint" ? "hint" : "fail"}`}
        >
          <span className="report-id">
            {row.id}
            {row.bt ? <span className="report-bt">{row.bt}</span> : null}
          </span>
          <span className="report-text">{row.text}</span>
          <span className="report-chip">
            {row.ok ? t.passRow : row.level === "hint" ? t.hintRow : t.failRow}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function InvoiceResult({
  t,
  computed,
  report,
  downloads,
  invoiceNumber,
  invoiceDate,
  leitwegId,
  onDownload,
}: {
  t: UiStrings;
  computed: ComputedInvoice;
  report: RuleRow[];
  downloads: DownloadLink[];
  invoiceNumber: string;
  invoiceDate: string;
  leitwegId?: string;
  onDownload?: (format: string) => void;
}) {
  return (
    <div className="tool-output">
      <div className="result-in" data-tool-output>
        <div className="result-head">
          <h3 className="result-title">{t.reportTitle}</h3>
          <span className="bt-note">EN&nbsp;16931</span>
        </div>
        <dl className="facts">
          <div>
            <dt>{t.factNumber}</dt>
            <dd>{invoiceNumber}</dd>
          </div>
          <div>
            <dt>{t.fldInvoiceDate}</dt>
            <dd>{isoDateDe(invoiceDate)}</dd>
          </div>
          <div>
            <dt>{t.factNet}</dt>
            <dd>{moneyDe(computed.lineNet)} €</dd>
          </div>
          <div>
            <dt>{t.factVat}</dt>
            <dd>{moneyDe(computed.vatAmount)} €</dd>
          </div>
          <div>
            <dt>{t.factTotal}</dt>
            <dd>{moneyDe(computed.grandTotal)} €</dd>
          </div>
          {leitwegId ? (
            <div>
              <dt>{t.fldLeitwegId}</dt>
              <dd>{leitwegId}</dd>
            </div>
          ) : null}
        </dl>
        {computed.taxCategory === "E" ? (
          <p className="klein-note">{t.kleinNote}</p>
        ) : null}
        <ReportRows rows={report} t={t} />
        <div className="downloads">
          {downloads.map((d) => (
            <a
              key={d.name}
              className="btn btn-outline download-item"
              href={d.href}
              download={d.name}
              onClick={() =>
                onDownload?.(
                  d.name.endsWith(".pdf") ? "pdf" : d.name.includes("-cii") ? "cii" : "ubl",
                )
              }
            >
              {d.label}
            </a>
          ))}
        </div>
        <p className="dl-hint">{t.dlHint}</p>
      </div>
    </div>
  );
}
