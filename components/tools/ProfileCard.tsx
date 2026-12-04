"use client";

import { useEffect, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

export const PROFILE_KEY = "erech-seller-profile";
export const PROFILE_EVENT = "erech-profile-saved";

export type SellerProfile = {
  company: string;
  vatId: string;
  street?: string;
  postcode?: string;
  city?: string;
  phone?: string;
  email?: string;
};

export function readProfile(): SellerProfile | null {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SellerProfile>;
    if (!parsed.company && !parsed.vatId) return null;
    return {
      company: typeof parsed.company === "string" ? parsed.company : "",
      vatId: typeof parsed.vatId === "string" ? parsed.vatId : "",
      street: typeof parsed.street === "string" ? parsed.street : "",
      postcode: typeof parsed.postcode === "string" ? parsed.postcode : "",
      city: typeof parsed.city === "string" ? parsed.city : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      email: typeof parsed.email === "string" ? parsed.email : "",
    };
  } catch {
    return null;
  }
}

/**
 * Unternehmensprofil: stored only in this browser (localStorage), no account.
 * The generator listens for PROFILE_EVENT and fills its seller fields.
 */
export function ProfileCard({ t }: { t: UiStrings }) {
  const [company, setCompany] = useState("");
  const [vatId, setVatId] = useState("");
  const [status, setStatus] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const p = readProfile();
    if (p) {
      setCompany(p.company);
      setVatId(p.vatId);
      setStatus(t.profSaved);
    }
  }, [t]);

  return (
    <section
      className="profile-card"
      data-tool="seller-profile"
      data-capability="seller-profile"
      data-operation="save"
      data-state={saved ? "done" : "idle"}
      aria-label={t.profTitle}
    >
      <h2 className="card-title">{t.profTitle}</h2>
      <p className="card-hint">{t.profHint}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!company.trim() && !vatId.trim()) {
            setSaved(false);
            setStatus(t.profEmpty);
            return;
          }
          try {
            window.localStorage.setItem(
              PROFILE_KEY,
              JSON.stringify({ company: company.trim(), vatId: vatId.trim() }),
            );
          } catch {
            /* storage unavailable — profile stays in the form only */
          }
          setSaved(true);
          setStatus(t.profSaved);
          window.dispatchEvent(new Event(PROFILE_EVENT));
        }}
      >
        <label className="fld">
          <span className="fld-label-row">
            <span className="fld-label">{t.profCompany}</span>
          </span>
          <input
            className="field"
            data-tool-input="profile-company"
            data-profile="company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            autoComplete="organization"
          />
        </label>
        <label className="fld">
          <span className="fld-label-row">
            <span className="fld-label">{t.profVatId}</span>
          </span>
          <input
            className="field"
            data-tool-input="profile-vat-id"
            data-profile="vat-id"
            value={vatId}
            onChange={(e) => setVatId(e.target.value)}
            autoComplete="off"
          />
        </label>
        <div className="tool-actions">
          <button
            type="submit"
            className="btn btn-primary"
            data-tool-primary
            data-primary="true"
            data-jtbd-action
          >
            {t.profSave}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            data-profile-clear
            onClick={() => {
              try {
                window.localStorage.removeItem(PROFILE_KEY);
              } catch {
                /* nothing stored */
              }
              setCompany("");
              setVatId("");
              setSaved(false);
              setStatus(t.profCleared);
              window.dispatchEvent(new Event(PROFILE_EVENT));
            }}
          >
            {t.profClear}
          </button>
        </div>
      </form>
      <p className="profile-status" data-profile-status data-tool-output aria-live="polite">
        {status}
      </p>
    </section>
  );
}
