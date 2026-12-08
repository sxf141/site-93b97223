// Site events → POST /api/_site/events (the site's own Worker, D1 table).
// No import of lib/site-config here: client tools import this module, and
// a client component never pulls site config into its bundle. The vendor
// tags live in lib/analytics-tags.ts (server-side only).

export type SiteEventName =
  | "page_view"
  | "tool_started"
  | "tool_completed"
  | "file_downloaded"
  | "paywall_shown"
  | "checkout"
  | "purchase"
  | "cancel_reason"
  | "task_error"
  | "tool_job";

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
    }).then((response) => response.body?.cancel()).catch(() => {});
  } catch {
    // events must never break the tool
  }
}

// Aggregate mode: classify a navigation without storing a visitor or referrer.
export function trackPageView(): void {
  const navigation = performance.getEntriesByType("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;
  const entrance = navigation?.type !== "reload" &&
    (!document.referrer || new URL(document.referrer).host !== location.host);
  trackEvent("page_view", { entrance });
  const page = window as Window & {
    __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
  };
  (page.__shipsiteEvents ??= []).push({
    name: "page_view", path: location.pathname, at: new Date().toISOString(),
  });
}
