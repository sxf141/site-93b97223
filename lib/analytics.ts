// Site events → POST /api/_site/events (the site's own Worker, D1 table).
// No import of lib/site-config here: client tools import this module, and
// a client component never pulls site config into its bundle. The vendor
// tags live in lib/analytics-tags.ts (server-side only).

export type SiteEventName =
  | "page_view"
  | "task_start"
  | "task_complete"
  | "export"
  | "tool_start"
  | "result"
  | "file_downloaded"
  | "paywall_shown"
  | "cta_click"
  | "first_paid_use"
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
    window.clarity?.("event", name);
    window.clarity?.("set", "funnel_step", name);
  } catch {
    // events must never break the tool
  }
}

export type FunnelTrack = (name: string, props?: Record<string, unknown>) => void;

type FunnelState = {
  version: string;
  ref: string;
  events: Array<{ name: string; props: Record<string, unknown>; at: string }>;
};

declare global {
  interface Window {
    __shipsiteFunnel?: FunnelState;
  }
}

// Copied unchanged from the plan's funnel contract (owner-accounts.md): the
// one delegate reports paywall_shown and cta_click from the data-shipsite
// marks the paywall and upgrade controls carry, and decorates same-origin
// data-shipsite-cta links with sfr/offer/variant/moment. One install per
// page load; track(name, props) is the site's event helper.
export function installShipsiteFunnel(track: FunnelTrack): FunnelState | null {
  if (typeof window === "undefined" || typeof document === "undefined") return null;
  if (window.__shipsiteFunnel) return window.__shipsiteFunnel;
  const MOMENTS = ["wait","limit","result","export","return","page"];
  const TAG = /^[a-z0-9][a-z0-9_.-]{0,39}$/i;
  const VARIANT = /^(?:[a-z0-9][a-z0-9_.-]{0,39}|[a-z][a-z0-9_]{2,15}:[a-z][a-z0-9_]{0,7}(?:,[a-z][a-z0-9_]{2,15}:[a-z][a-z0-9_]{0,7})*)$/;
  const ref = Array.from(crypto.getRandomValues(new Uint8Array(8)), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  const state: FunnelState = { version: "selling-funnel.v1", ref: ref, events: [] };
  window.__shipsiteFunnel = state;
  function own(el: Element) {
    const out: Record<string, string> = {};
    const moment = el.getAttribute("data-shipsite-moment");
    if (moment && MOMENTS.indexOf(moment) >= 0) out.moment = moment;
    const offer = el.getAttribute("data-shipsite-offer");
    if (offer && TAG.test(offer)) out.offer_id = offer;
    const variant = el.getAttribute("data-shipsite-variant");
    if (variant && variant.length <= 80 && VARIANT.test(variant)) out.variant = variant;
    return out;
  }
  function tagsOf(el: Element) {
    const out = own(el);
    const wall = el.closest("[data-shipsite-paywall]");
    if (wall && wall !== el) { const w = own(wall); for (const key in w) if (!(key in out)) out[key] = w[key]; }
    return out;
  }
  function report(name: string, props: Record<string, unknown>) {
    const body = Object.assign({}, props, { ref: ref });
    state.events.push({ name: name, props: body, at: new Date().toISOString() });
    try { track(name, body); } catch (e) {}
  }
  function decorate(a: Element) {
    if (!a || !a.getAttribute || !a.getAttribute("href")) return;
    try {
      const url = new URL(a.getAttribute("href") as string, location.href);
      if (url.origin !== location.origin) return;
      const t = tagsOf(a);
      url.searchParams.set("sfr", ref);
      if (t.offer_id) url.searchParams.set("offer", t.offer_id);
      if (t.variant) url.searchParams.set("variant", t.variant);
      if (t.moment) url.searchParams.set("moment", t.moment);
      const next = url.pathname + url.search + url.hash;
      if (a.getAttribute("href") !== next) a.setAttribute("href", next);
    } catch (e) {}
  }
  function shown(el: Element) {
    if (el.closest("[hidden]") || el.closest("[aria-hidden=true]")) return false;
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity || 1) > 0;
  }
  const showing = new WeakSet<Element>();
  function scan() {
    document.querySelectorAll("[data-shipsite-paywall]").forEach(function (el) {
      const now = shown(el);
      if (now && !showing.has(el)) { showing.add(el); report("paywall_shown", tagsOf(el)); }
      else if (!now && showing.has(el)) showing.delete(el);
    });
    document.querySelectorAll("a[data-shipsite-cta]").forEach(decorate);
  }
  document.addEventListener("click", function (event) {
    const el = event.target && (event.target as Element).closest ? (event.target as Element).closest("[data-shipsite-cta]") : null;
    if (!el) return;
    const a = el.closest("a[href]");
    if (a) decorate(a);
    report("cta_click", tagsOf(el));
  }, true);
  let pending = false;
  function later() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; scan(); });
  }
  new MutationObserver(later).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "class", "style", "open", "data-state", "aria-hidden"] });
  // A card that fades or grows in becomes visible after its last mutation: read it again when the motion ends.
  document.addEventListener("transitionend", later, true);
  document.addEventListener("animationend", later, true);
  window.addEventListener("load", later);
  scan();
  return state;
}

// Aggregate mode: classify a navigation without storing a visitor or referrer.
export function trackPageView(): void {
  const navigation = performance.getEntriesByType("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;
  const entrance = navigation?.type !== "reload" &&
    (!document.referrer || new URL(document.referrer).host !== location.host);
  trackEvent("page_view", { entrance });
  // The one funnel delegate, installed beside the site's event helper.
  installShipsiteFunnel(trackEvent as FunnelTrack);
  const page = window as Window & {
    __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
  };
  (page.__shipsiteEvents ??= []).push({
    name: "page_view", path: location.pathname, at: new Date().toISOString(),
  });
}
