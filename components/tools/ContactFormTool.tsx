"use client";

import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type ContactState = "idle" | "sending" | "sent" | "error" | "limited";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactFormTool({ t }: { t: UiStrings }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<ContactState>("idle");
  const [emailErr, setEmailErr] = useState(false);
  const [messageErr, setMessageErr] = useState(false);

  const statusText =
    state === "sending"
      ? t.ctSending
      : state === "sent"
        ? t.ctSent
        : state === "error"
          ? t.ctError
          : state === "limited"
            ? t.ctRateLimited
            : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    const badEmail = !EMAIL_RE.test(email.trim());
    const emptyMsg = message.trim().length === 0;
    setEmailErr(badEmail);
    setMessageErr(emptyMsg);
    if (badEmail || emptyMsg) {
      setState("idle");
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), message: message.trim() }),
      });
      if (res.status === 429) {
        setState("limited");
        return;
      }
      if (!res.ok) {
        setState("error");
        return;
      }
      setState("sent");
      setMessage("");
    } catch {
      setState("error");
    }
  }

  return (
    <section
      className="tool-card contact-card"
      data-tool="contact-message"
      data-capability="contact-message"
      data-operation="send"
      data-state={
        state === "sent" ? "done" : state === "error" || state === "limited" ? "error" : "idle"
      }
      aria-label={t.ctLabel}
    >
      <h2 className="card-title">{t.ctLabel}</h2>
      <form data-shipsite-contact noValidate onSubmit={submit}>
        <label className="fld">
          <span className="fld-label">{t.ctEmail}</span>
          <input
            className="field"
            type="email"
            name="email"
            data-tool-input="email"
            data-contact="email"
            autoComplete="email"
            placeholder={t.phEmail}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailErr) setEmailErr(false);
            }}
            aria-invalid={emailErr || undefined}
          />
          {emailErr ? (
            <span className="fld-err" role="alert">
              {t.ctInvalidEmail}
            </span>
          ) : null}
        </label>
        <label className="fld">
          <span className="fld-label">{t.ctMessage}</span>
          <textarea
            className="field"
            name="message"
            rows={6}
            data-tool-input="message"
            data-contact="message"
            placeholder={t.phMessage}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (messageErr) setMessageErr(false);
            }}
            aria-invalid={messageErr || undefined}
          />
          {messageErr ? (
            <span className="fld-err" role="alert">
              {t.ctEmptyMessage}
            </span>
          ) : null}
        </label>
        <div className="tool-actions">
          <button
            type="submit"
            className="btn btn-primary"
            data-tool-primary
            data-primary="true"
            data-jtbd-action
            aria-disabled={state === "sending" ? true : undefined}
          >
            {state === "sending" ? t.ctSending : t.ctSend}
          </button>
        </div>
        <p
          className={`status-strip${state === "sent" ? " is-done" : state === "error" || state === "limited" ? " is-error" : ""}`}
          data-shipsite-status
          data-contact-status
          role="status"
          aria-live="polite"
        >
          {statusText}
        </p>
      </form>
    </section>
  );
}
