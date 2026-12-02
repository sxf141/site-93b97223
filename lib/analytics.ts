// Site events → POST /api/_site/events (the site's own Worker, D1 table).
// No import of lib/site-config here: client tools import this module, and
// a client component never pulls site config into its bundle. The vendor
// tags live in lib/analytics-tags.ts (server-side only).

export type SiteEventName =
  | "page_view"
  | "tool_started"
  | "tool_completed"
  | "file_downloaded"
  | "checkout"
  | "purchase"
  | "cancel_reason"
  | "task_error"
  | "tool_job";

const ENTRY_FLAG = "sv_page_viewed";
const LAST_VISIT = "sv_last_visit";
const LANDING_KEY = "sv_landing";

export function trackEvent(
  name: SiteEventName,
  props?: Record<string, unknown>,
): void {
  try {
    const payload = JSON.stringify({
      name,
      path: window.location.pathname,
      props: props ?? {},
    });
    void fetch("/api/_site/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // events must never break the tool
  }
}

export function rememberLanding(): void {
  try {
    if (!sessionStorage.getItem(LANDING_KEY)) {
      sessionStorage.setItem(
        LANDING_KEY,
        document.referrer || window.location.href,
      );
    }
  } catch {
    // private mode
  }
}

export function trackPageView(): void {
  let entrance = false;
  let returning = false;
  try {
    if (!sessionStorage.getItem(ENTRY_FLAG)) {
      entrance = true;
      sessionStorage.setItem(ENTRY_FLAG, "1");
    }
    const today = new Date().toISOString().slice(0, 10);
    const last = localStorage.getItem(LAST_VISIT);
    returning = Boolean(last) && last !== today;
    localStorage.setItem(LAST_VISIT, today);
  } catch {
    // storage blocked — send the plain event
  }
  rememberLanding();
  trackEvent("page_view", { entrance, returning });
}
