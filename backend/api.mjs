import { lookupSettlement } from "./settlement.mjs";
import { billing, checkoutOptions, subscription } from "./payments.mjs";
// The site's own API. worker.mjs routes every /api/* request here before the
// static-asset fallback. JSON answers carry honest errors; a browser that
// opens an account route (Accept text/html / navigate) is sent on its way,
// a script's fetch (Accept application/json) gets the JSON contract answer.

const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SECURITY_HEADERS, ...extraHeaders },
  });
}

function hex(bytes) {
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (x) => x.toString(16).padStart(2, "0")).join("");
}

const EVENT_NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isBrowser(request) {
  const mode = request.headers.get("sec-fetch-mode") || "";
  const accept = request.headers.get("accept") || "";
  // only a browser navigation (a typed URL) is sent to the page; a fetch() from the page
  // answers JSON
  return request.method === "GET" && (mode === "navigate" || accept.includes("text/html"));
}

function originOf(request) {
  return new URL(request.url).origin;
}

// --- in-isolate sliding window (per visitor / per account-minute) ---------
const hitWindows = new Map();
function rateLimited(key, max, windowMs = 60_000) {
  const now = Date.now();
  const hits = (hitWindows.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    hitWindows.set(key, hits);
    return true;
  }
  hits.push(now);
  hitWindows.set(key, hits);
  if (hitWindows.size > 10_000) hitWindows.clear();
  return false;
}

function visitorKey(request) {
  return (
    request.headers.get("x-shipsite-qa-visit") ||
    cookieValue(request, "shipsite_vid") ||
    request.headers.get("cf-connecting-ip") ||
    "unknown"
  );
}

function cookieValue(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq) === name) return part.slice(eq + 1);
  }
  return "";
}

const SESSION_COOKIE = "shipsite_session";

// --- sessions (shipsite_sessions: id, token_hash, user_sub, user_email, expires_at)
async function sessionFromRequest(env, request) {
  if (!env.DB) return null;
  const token = cookieValue(request, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare("SELECT user_sub, user_email, expires_at FROM shipsite_sessions WHERE token_hash = ?").bind(tokenHash).first();
  // OAuth state rows share this table but are not buyer sessions.
  if (!row?.user_sub || row.user_sub === 'oauth_state' || !(Date.parse(row.expires_at) > Date.now())) return null;
  return { sub: row.user_sub, email: row.user_email, tokenHash };
}

// --- metering (usage_counters: account_id, period, used) ------------------
async function usedInPeriod(env, accountId, period) {
  const row = await env.DB.prepare("SELECT used FROM usage_counters WHERE account_id = ? AND period = ?").bind(accountId, period).first();
  return row ? row.used : 0;
}

async function bumpCounter(env, accountId, period) {
  await env.DB.prepare(
    "INSERT INTO usage_counters (account_id, period, used, updated_at) VALUES (?, ?, 1, ?) " +
      "ON CONFLICT (account_id, period) DO UPDATE SET used = used + 1, updated_at = excluded.updated_at"
  )
    .bind(accountId, period, new Date().toISOString())
    .run();
}

function monthPeriod(date = new Date()) {
  return `pro-${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function minutePeriod(date = new Date()) {
  return `rate-${date.toISOString().slice(0, 16)}`;
}

// --- plans ---------------------------------------------------------------
const PLAN_CATALOG = {
  "free": {
    "id": "free",
    "name": "Free",
    "billing_period": "none",
    "price_usd": 0,
    "limits": {
      "invoices_per_run": 1,
      "saved_customers": 0,
      "saved_items": 0,
      "saved_templates": 0
    },
    "entitlements": [
      "Create and download one invoice per run. No saved details."
    ]
  },
  "regular": {
    "id": "regular",
    "name": "Repeat",
    "billing_period": "month",
    "price_usd": 9,
    "limits": {
      "invoices_per_run": 1,
      "saved_customers": 50,
      "saved_items": 100,
      "saved_templates": 10
    },
    "entitlements": [
      "Bill regular customers without retyping their details.",
      "1 invoice per run, 50 customer profiles, 100 saved items, 10 saved templates."
    ],
    "intro_offer": {
      "kind": "first_period_price",
      "price_usd": 4.5,
      "label": "$4.50 for the first month for new customers, then $9 monthly"
    }
  },
  "regular-year": {
    "id": "regular-year",
    "name": "Repeat",
    "billing_period": "year",
    "price_usd": 90,
    "limits": {
      "invoices_per_run": 1,
      "saved_customers": 50,
      "saved_items": 100,
      "saved_templates": 10
    },
    "entitlements": [
      "Bill regular customers without retyping their details.",
      "1 invoice per run, 50 customer profiles, 100 saved items, 10 saved templates."
    ]
  },
  "batch": {
    "id": "batch",
    "name": "Batch",
    "billing_period": "month",
    "price_usd": 15,
    "limits": {
      "invoices_per_run": 25,
      "saved_customers": 200,
      "saved_items": 500,
      "saved_templates": 30
    },
    "entitlements": [
      "Prepare several invoices at once instead of one by one.",
      "25 invoices per run, 200 customer profiles, 500 saved items, 30 saved templates."
    ]
  },
  "batch-year": {
    "id": "batch-year",
    "name": "Batch",
    "billing_period": "year",
    "price_usd": 150,
    "limits": {
      "invoices_per_run": 25,
      "saved_customers": 200,
      "saved_items": 500,
      "saved_templates": 30
    },
    "entitlements": [
      "Prepare several invoices at once instead of one by one.",
      "25 invoices per run, 200 customer profiles, 500 saved items, 30 saved templates."
    ]
  }
};

// --- handlers ------------------------------------------------------------

async function handleHealth() {
  return json({ ok: true });
}

async function handleEventPost(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  const name = typeof body?.name === "string" ? body.name : "";
  if (name === "checkout_completed" || name === "purchase") return json({ error: "server_event_only" }, 422);
  if (!EVENT_NAME_RE.test(name)) return json({ error: "invalid_name" }, 422);
  const visit = request.headers.get("x-shipsite-qa-visit") || cookieValue(request, "shipsite_vid");
  if (visit && rateLimited(`event:${visit}`, 120)) return json({ error: "rate_limited" }, 429);
  if (!env.DB) return json({ error: "storage_unavailable" }, 503);
  await ensureSchema(env);
  const props = body?.props && typeof body.props === "object" ? body.props : {};
  const path = typeof body?.path === "string" ? body.path.slice(0, 300) : "";
  await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(`evt_${hex(8)}`, name, path, JSON.stringify(props), new Date().toISOString(), typeof body.sid === "string" ? body.sid.slice(0, 128) : null)
    .run();
  if (Math.random() < 0.02) {
    await env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?")
      .bind(new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString())
      .run();
  }
  return json({ ok: true });
}

// The two tables the site writes. A fresh local or preview database (one the
// migrations under migrations/ were not applied to yet) gets them on first
// use, so a visitor's message is stored rather than answered with a 500.
let schemaReady = null;
async function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = env.DB.batch([
      env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS shipsite_contact_messages (id TEXT PRIMARY KEY, path TEXT, payload TEXT NOT NULL, created_at TEXT NOT NULL)",
      ),
      // Bootstrap the 0001 shape; 0002 adds sid when migrations run.
      env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS shipsite_events (id TEXT PRIMARY KEY, name TEXT NOT NULL, path TEXT, props TEXT, occurred_at TEXT NOT NULL, sid TEXT)",
      ),
    ]).catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}

async function handleContactPost(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const fields = {};
  if (!EMAIL_RE.test(email)) fields.email = "Bitte eine gültige E-Mail-Adresse angeben.";
  if (!message) fields.message = "Bitte schreiben Sie Ihre Nachricht.";
  if (Object.keys(fields).length > 0) return json({ error: "validation", fields }, 422);
  const visit = request.headers.get("x-shipsite-qa-visit") || cookieValue(request, "shipsite_vid");
  // 5 messages a minute is a spam guard; a visitor who corrects a typo and
  // resends (or a second form on the same visit) must not be refused.
  if (visit && rateLimited(`contact:${visit}`, 20)) return json({ error: "rate_limited" }, 429);
  if (!env.DB) return json({ error: "storage_unavailable" }, 503);
  await ensureSchema(env);
  const payload = { name: typeof body?.name === "string" ? body.name.slice(0, 200) : "", email, message: message.slice(0, 5000) };
  await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
    .bind(`msg_${hex(8)}`, typeof body?.path === "string" ? body.path.slice(0, 300) : "", JSON.stringify(payload), new Date().toISOString())
    .run();
  return json({ ok: true });
}

// --- Google sign-in -------------------------------------------------------

function authorizeUrl(origin, clientId, state) {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", `${origin}/api/auth/google/callback`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  return url.toString();
}

async function handleAuthStart(request, env) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return json({ error: "google_auth_not_configured" }, 503);
  }
  const origin = originOf(request);
  const state = hex(16);
  const next = safeReturn(new URL(request.url).searchParams.get("next"), request.url);
  await env.DB.prepare("INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, expires_at) VALUES (?, ?, 'oauth_state', ?, ?)")
    .bind(`st_${hex(8)}`, await sha256Hex(state), next.startsWith("/") ? next : "/", new Date(Date.now() + 10 * 60_000).toISOString())
    .run();
  return new Response(null, { status: 302, headers: { location: authorizeUrl(origin, env.GOOGLE_CLIENT_ID, state), "cache-control": "no-store" } });
}

async function handleAuthCallback(request, env) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return json({ error: "google_auth_not_configured" }, 503);
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state") || "";
  if (!code || !state) return json({ error: "missing_code_or_state" }, 400);
  const stateRow = await env.DB.prepare("SELECT id, user_email, expires_at FROM shipsite_sessions WHERE token_hash = ? AND user_sub = 'oauth_state'").bind(await sha256Hex(state)).first();
  if (!stateRow || new Date(stateRow.expires_at).getTime() < Date.now()) return json({ error: "invalid_state" }, 400);
  await env.DB.prepare("DELETE FROM shipsite_sessions WHERE id = ?").bind(stateRow.id).run();

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${originOf(request)}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenResponse.ok) return json({ error: "token_exchange_failed" }, 502);
  const tokens = await tokenResponse.json();
  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${tokens.access_token}` },
  });
  if (!profileResponse.ok) return json({ error: "profile_fetch_failed" }, 502);
  const profile = await profileResponse.json();

  const token = hex(24);
  await env.DB.prepare("INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, expires_at) VALUES (?, ?, ?, ?, ?)")
    .bind(`se_${hex(8)}`, await sha256Hex(token), String(profile.sub || ""), String(profile.email || ""), new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString())
    .run();
  const next = safeReturn(stateRow.user_email, request.url);
  return new Response(null, {
    status: 302,
    headers: {
      location: next,
      "set-cookie": `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${30 * 24 * 3600}`,
      "cache-control": "no-store",
    },
  });
}

async function handleAuthMe(request, env) {
  const session = await sessionFromRequest(env, request);
  if (!session) return json({ signed_in: false });
  return json({ signed_in: true, email: session.email });
}

async function handleAuthLogout(request, env) {
  const token = cookieValue(request, SESSION_COOKIE);
  if (token && env.DB) {
    await env.DB.prepare("DELETE FROM shipsite_sessions WHERE token_hash = ?").bind(await sha256Hex(token)).run();
  }
  return json({ ok: true }, 200, { "set-cookie": `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0` });
}

// --- plans (public) -------------------------------------------------------

async function handlePayPlan(request, env) {
  const session = await sessionFromRequest(env, request).catch(() => null);
  await reconcile(request, env, session).catch(() => {});
  const row = session ? await subscription(env, session.sub) : null;
  const tier = row?.tier;
  const expires = typeof row?.paid_until === 'number' ? row.paid_until * (row.paid_until < 1e12 ? 1000 : 1) : Date.parse(row?.paid_until);
  const plan = row && expires > Date.now() && Object.hasOwn(PLAN_CATALOG,tier) ? tier : 'free';
  const storageKey = plan === 'free' ? null : 'invoices:'+await sha256Hex(JSON.stringify([env.SHIPSITE_PROJECT_ID,session.sub]));
  return json({ paid: plan !== 'free', plan, limits: PLAN_CATALOG[plan].limits, plans: PLAN_CATALOG },200,storageKey ? {'X-Invoice-Library':storageKey} : {});
}

// --- pdf import (Pro, metered, Gemini Flash on the owner's key) -----------

const PDF_MAX = 5 * 1024 * 1024;
const PDF_MIN = 100 * 1024;
const IMPORTS_PER_MINUTE = 5;
// Hard upper bounds: nothing on this route may wait longer than this (QA: < 30 s).
const PARSE_TIMEOUT_MS = 10_000;
const UPSTREAM_TIMEOUT_MS = 20_000;

function withTimeout(promise, ms, code, message) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error(message), { code })), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function pdfMagicOk(bytes) {
  return bytes.length > 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
}

const EXTRACTION_PROMPT = `Du liest eine Rechnung als PDF und gibst NUR ein JSON-Objekt zurück (kein Markdown, keine Erklärung) mit genau diesen Feldern:
{"invoice_number": string, "invoice_date": "YYYY-MM-DD", "seller_name": string, "seller_vat_id": string, "buyer_name": string, "buyer_vat_id": string,
 "line_items": [{"description": string, "quantity": number, "unit_price": number}], "vat_rate": number}
Fehlende Werte sind "". vat_rate ist der Steuersatz in Prozent (z. B. 19). Benutze Punkt als Dezimaltrennzeichen.`;

async function handlePdfImport(request, env) {
  // Bounded from the first line: the session lookup and the body each stop after PARSE_TIMEOUT_MS,
  // and nothing in this handler waits on the model (sales are paused, so nobody reaches it).
  const session = await withTimeout(sessionFromRequest(env, request), PARSE_TIMEOUT_MS, "storage_unavailable", "session lookup timed out").catch(() => null);
  const origin = originOf(request);
  if (isBrowser(request)) {
    return new Response(null, { status: 302, headers: { location: `${origin}/e-rechnung-aus-pdf/`, "cache-control": "no-store" } });
  }
  let form;
  try {
    form = await withTimeout(request.formData(), PARSE_TIMEOUT_MS, "invalid_body", "request body timed out");
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  if (form.get("consent") !== "true") return json({ error: "consent_required" }, 422);
  const file = form.get("pdf") ?? form.get("file");
  if (!(file && typeof file === "object" && "arrayBuffer" in file)) return json({ error: "file_required" }, 422);
  if (file.size > PDF_MAX) return json({ error: "file_too_large" }, 413);
  if (file.size < PDF_MIN) return json({ error: "file_too_small" }, 413);
  const bytes = new Uint8Array(await withTimeout(file.arrayBuffer(), PARSE_TIMEOUT_MS, "invalid_body", "file read timed out").catch(() => new ArrayBuffer(0)));
  if (!pdfMagicOk(bytes)) return json({ error: "not_a_pdf", detail: "Die Datei ist kein lesbares PDF." }, 415);

  // Everyone is free while sales are paused: the metered import needs Pro. Signed out or free is
  // answered at once, before any AI call; a missing key is its own state, not a hang.
  if (!session) return json({ error: "plan_required", tier: "pro", detail: "Der PDF-Import gehört zu Pro." }, 402);
  if (!env.LLM_API_KEY) return json({ error: "api_key_missing", detail: "Der KI-Import ist noch nicht verbunden." }, 503);
  return json({ error: "plan_required", tier: "pro", detail: "Pro ist noch nicht freigeschaltet." }, 402);
}

async function handlePdfImportRun(request, env) {
  const session = await sessionFromRequest(env, request);
  if (!session) return json({ error: "unauthenticated" }, 401);
  if (!env.LLM_API_KEY) return json({ error: "api_key_missing", detail: "AI-Import ist noch nicht verbunden. Bitte später erneut versuchen." }, 503);
  // metering + provider call (reached only with Pro, after handlePdfImport)
  return json({ error: "plan_required", tier: "pro" }, 402);
}

async function handlePdfImportUsage(request, env) {
  const session = await sessionFromRequest(env, request);
  if (!session) return json({ error: "unauthenticated" }, 401);
  let used = 0;
  if (env.DB) used = await usedInPeriod(env, session.sub, monthPeriod()).catch(() => 0);
  return json({ tier: "free", used, limit: 0 });
}

// --- payments -------------------------------------------------------------
function paymentRedirect(location) {
  return new Response(null, { status: 302, headers: { location, 'cache-control': 'no-store' } });
}

// Only an authenticated buyer can refresh an exact outstanding checkout.
// Carry the reference separately from the login cookie across hosted return.
async function reconcile(request, env, session, ref = cookieValue(request, 'invoice_pending')) {
  const payment = billing(env, request, session);
  if (!session || !ref || !payment.eligible || payment.live) return;
  const saved = await env.DB.prepare(`SELECT * FROM billing_orders WHERE ref=? AND buyer=? AND project=?
    AND store=? AND mode='test' AND session_id IS NOT NULL AND order_id IS NULL AND created_at>?`)
    .bind(ref,session.sub,env.SHIPSITE_PROJECT_ID,env.WAFFO_STORE_ID,new Date(Date.now()-3600000).toISOString()).first();
  if (!saved) return;
  const event = await withTimeout(lookupSettlement(payment.client(),saved),2500,'settlement_timeout','Settlement unavailable');
  if (event) await recordPaidCheckout(event,env,'test');
}

function safeReturn(raw, base) {
  if (!raw?.startsWith('/') || /^\/[/\\]|[\x00-\x1f]/.test(raw)) return '/';
  const url = new URL(raw, base);
  if (url.pathname === '/api/pay/portal') return url.pathname;
  if (url.pathname === '/api/pay/checkout') {
    const tier = url.searchParams.get('plan');
    if (!Object.hasOwn(PLAN_CATALOG,tier) || tier === 'free') return '/pricing/';
    const query = new URLSearchParams({plan:tier});
    for (const [key,pattern] of Object.entries({sfr:/^[a-f0-9]{16}$/,offer:/^[a-z0-9][a-z0-9_.-]{0,39}$/,variant:/^[a-z0-9][a-z0-9_.-]{0,39}$/,moment:/^page$/})) {
      const value = url.searchParams.get(key);
      if (value && pattern.test(value)) query.set(key,value);
    }
    return '/api/pay/checkout?' + query;
  }
  return /^\/(?!api(?:\/|$))[a-z0-9/-]*$/i.test(url.pathname) && !url.pathname.startsWith('//') ? url.pathname + url.search + url.hash : '/';
}

async function handleCheckout(request, env) {
  const url = new URL(request.url);
  const tier = url.searchParams.get('plan');
  const valid = Object.hasOwn(PLAN_CATALOG, tier) && tier !== 'free';
  const props = {provider:'waffo', ...(valid ? {tier, plan_id:tier} : {}), ...(env.SHIPSITE_ENVIRONMENT !== "production" ? {test:true} : {}), site_version_id:env.SHIPSITE_EVENT_VERSION,
    ...(request.headers.has('x-shipsite-probe') ? {probe:1} : {})};
  async function outcome(name, response, reason) {
    // One terminal observation per request, independent of the redirect destination.
    try {
      await env.DB.prepare('INSERT INTO shipsite_events (id,name,path,props,occurred_at) VALUES (?,?,?,?,?)')
        .bind('evs_'+hex(8),name,'/pricing/',JSON.stringify(reason ? {reason,test:props.test,probe:props.probe,site_version_id:props.site_version_id} : props),new Date().toISOString()).run();
    } catch { console.warn('Checkout event unavailable'); }
    return response;
  }
  const unavailable = reason => outcome('checkout_error', paymentRedirect('/pricing/?checkout=unavailable'), reason);
  try {
    const session = await sessionFromRequest(env, request);
    const payment = billing(env, request, session);
    if (!valid || !Object.hasOwn(payment.products, tier)) return outcome('checkout_error',json({error:'unknown_plan'},400),'invalid_plan');
    // The plan already encodes its cycle. Reject any conflicting explicit period.
    for (const key of ['interval', 'period', 'billing_period']) {
      if (url.searchParams.getAll(key).some(value => value !== PLAN_CATALOG[tier].billing_period)) {
        return outcome('checkout_error',json({error:'wrong_interval'},400),'wrong_interval');
      }
    }
    if (!payment.status.ready) return unavailable('other');
    if (!session) {
      const next = safeReturn(url.pathname + url.search, url.origin);
      return outcome('checkout_login_required', paymentRedirect('/api/auth/google/start?next=' + encodeURIComponent(next)));
    }
    if (!payment.eligible) return unavailable('other');
    const previous = await subscription(env, session.sub);
    const options = checkoutOptions(env, session, tier, previous, url.origin);
    const ref = crypto.randomUUID();
    const mode = payment.live ? 'prod' : 'test';
    const plan = PLAN_CATALOG[tier];
    const cents = options.couponId ? 450 : plan.price_usd * 100;
    options.orderMerchantExternalId = ref;
    options.metadata.order_ref = ref;
    const tags = new URL(safeReturn(url.pathname + url.search, url.origin), url.origin).searchParams;
    options.metadata.shipsite_plan = tier;
    for (const [key, field] of Object.entries({sfr:'ref',offer:'offer_id',variant:'variant',moment:'moment'})) {
      const value = tags.get(key);
      if (value) {
        props[field] = value;
        options.metadata['shipsite_' + (key === 'sfr' ? 'ref' : key)] = value;
      }
    }
    if (props.probe) options.metadata.probe = '1';
    options.successUrl += '?ref=' + ref;
    // Waffo rejects even an explicit false when a coupon is attached.
    if (!options.couponId) options.allowPromotionCodes = false;
    await env.DB.prepare(`INSERT INTO billing_orders(ref,project,store,mode,buyer,product,tier,period,currency,cents,coupon,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).bind(ref,env.SHIPSITE_PROJECT_ID,options.storeId,mode,session.sub,options.productId,tier,plan.billing_period,'USD',cents,options.couponId ?? null,new Date().toISOString()).run();
    const {checkoutUrl, sessionId} = await payment.client().checkout.authenticated.create(options);
    if (!sessionId || new URL(checkoutUrl).protocol !== 'https:') throw new Error('Incomplete checkout');
    const digest = await sha256Hex(JSON.stringify([mode,options.storeId,ref]));
    await env.DB.batch([
      env.DB.prepare('UPDATE billing_orders SET session_id=? WHERE ref=?').bind(sessionId,ref),
      env.DB.prepare('INSERT INTO shipsite_events (id,name,path,props,occurred_at) VALUES (?,?,?,?,?)').bind('evs_'+digest.slice(0,16),'checkout_started','/pricing/',JSON.stringify({...props,order_id:digest}),new Date().toISOString())
    ]);
    const redirect = paymentRedirect(checkoutUrl);
    if (!payment.live) redirect.headers.set('set-cookie', `invoice_pending=${ref}; HttpOnly; Secure; SameSite=Lax; Path=/api/pay; Max-Age=3600`);
    return redirect;
  } catch (error) {
    return unavailable(/timeout|timed out|network|fetch failed|abort/i.test(String(error)) ? 'timeout_or_network' : 'other');
  }
}

// Waffo public verification keys and signing format: @waffo/pancake-ts, src/webhooks.ts.
// Use Worker-native WebCrypto; do not load the Node SDK into the request runtime.
const waffoKeys = {
  "test": "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxnmRY6yMMA3lVqmAU6ZGb1sjL/+r/z6E+ZjkXaDAKiqOhk9rpazni0bNsGXwmftTPk9jy2wn+j6JHODD/WH/SCnSfvKkLIjy4Hk7BuCgB174C0ydan7J+KgXLkOwgCAxxB68t2tezldwo74ZpXgnF49opzMvQ9prEwIAWOE+kV9iK6gx/AckSMtHIHpUesoPDkldpmFHlB2qpf1vsFTZ5kD6DmGl+2GIVK01aChy2lk8pLv0yUMu18v44sLkO5M44TkGPJD9qG09wrvVG2wpOTVCn1n5pP8P+HRLcgzbUB3OlZVfdFurn6EZwtyL4ZD9kdkQ4EZE/9inKcp3c1h4xwIDAQAB",
  "prod": "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAz+xApdTIb4ua+DgZKQ54iBsD82ybyhGCLRETONW4Jgbb3A8DUM1LqBk6r/CmTOCHqLalTQHNigvP3R5zkDNXiRJz6gA4MJ/+8K0+mnEE2RISQzN+Qu65TNd6svb+INm/kMaftY4uIXr6y6kchtTJdwnQhcKdAL2v7h7IFnkVelQsKxDdb2PqX8xX/qwd01iXvMcpCCaXovUwZsxH2QN5ZKBTseJivbhUeyJCco4fdUyxOMHe2ybCVhyvim2uxAl1nkvL5L8RCWMCAV55LLo09OhmLahz/DYNu13YLVP6dvIT09ZFBYU6Owj1NxdinTynlJCFS9VYwBgmftosSE1UdwIDAQAB"
};
async function verifyWaffo(payload, signature, mode) {
  const t = signature.match(/(?:^|,)\s*t=(\d+)(?=,|$)/)?.[1];
  const v1 = signature.match(/(?:^|,)\s*v1=([a-zA-Z0-9+/]+=*)(?=,|$)/)?.[1];
  const age = Date.now() - Number(t);
  if (!t || !v1 || !Number.isFinite(age) || age < -60000 || age > 45 * 60000) throw new Error('Invalid signature metadata');
  const decode = str => Uint8Array.from(atob(str), c => c.charCodeAt(0));
  const algorithm = {name:'RSASSA-PKCS1-v1_5', hash:'SHA-256'};
  const key = await crypto.subtle.importKey('spki', decode(waffoKeys[mode]), algorithm, false, ['verify']);
  if (!await crypto.subtle.verify(algorithm, key, decode(v1), new TextEncoder().encode(`${t}.${payload}`))) throw new Error('Invalid signature');
  return JSON.parse(payload);
}

// Only Waffo's signed initial paid subscription cycle is a conversion. A
// checkout session by itself can complete without a charge (e.g. a trial).
async function handlePayWebhook(request, env) {
  const mode = { preview: "test", production: "prod" }[env.SHIPSITE_ENVIRONMENT];
  if (!mode || !env.WAFFO_STORE_ID || !env.SHIPSITE_PROJECT_ID) {
    return json({ error: "payment_not_configured" }, 503);
  }
  const signature = request.headers.get("x-waffo-signature");
  if (!signature) return json({ error: "invalid_signature" }, 401);
  let event;
  try {
    event = await verifyWaffo(await request.text(), signature, mode);
  } catch {
    return json({ error: "invalid_signature" }, 401);
  }
  return recordPaidCheckout(event, env, mode);
}

// Called only after signature verification. Never store invoice, buyer,
// subscription or provider order identifiers as analytics properties.
export async function recordPaidCheckout(event, env, mode) {
  const d = event?.data;
  const ack = () => json({received:true});
  if (event?.storeId !== env.WAFFO_STORE_ID || event.mode !== mode ||
      !d?.orderMerchantExternalId || typeof d.orderId !== 'string' || !d.orderId ||
      !d.merchantProvidedBuyerIdentity || d.currency !== 'USD') return ack();
  const order = await env.DB.prepare(`SELECT * FROM billing_orders WHERE ref=? AND project=? AND store=? AND mode=? AND buyer=? AND session_id IS NOT NULL`)
    .bind(d.orderMerchantExternalId,env.SHIPSITE_PROJECT_ID,event.storeId,mode,d.merchantProvidedBuyerIdentity).first();
  if (!order || !order.session_id || order.session_id === d.orderId ||
      (d.checkoutSessionId !== undefined && d.checkoutSessionId !== order.session_id) ||
      (order.order_id && order.order_id !== d.orderId)) return ack();
  for (const meta of [d.productMetadata,d.orderMetadata]) {
    if (meta && ((meta.shipsite_project_id && meta.shipsite_project_id !== order.project) ||
      (meta.shipsite_tier_id && meta.shipsite_tier_id !== order.tier) || (meta.order_ref && meta.order_ref !== order.ref))) return ack();
  }
  const plan = PLAN_CATALOG[order.tier];
  if (!plan || order.period !== plan.billing_period || order.product !== billing(env).products[order.tier] ||
      (d.productId && d.productId !== order.product) || d.productMetadata?.shipsite_tier_id !== order.tier ||
      d.productMetadata?.shipsite_project_id !== order.project || order.currency !== d.currency) return ack();
  if (mode === 'test') {
    const expectedCoupon = order.coupon ? billing(env).couponId : null;
    if (d.productId !== order.product || !d.billingPeriod ||
        (order.coupon && (order.tier !== 'regular' || order.coupon !== expectedCoupon)) ||
        order.cents !== (expectedCoupon ? 450 : plan.price_usd * 100) ||
        (d.periodNumber === 1 && (d.couponId ?? null) !== expectedCoupon)) return ack();
  }
  const digest = await sha256Hex(JSON.stringify([mode,order.store,order.ref]));
  const id = await sha256Hex(JSON.stringify([mode,order.store,d.orderId]));
  const now = new Date().toISOString();
  const log = (name,amount,key=id) => env.DB.prepare(`INSERT OR IGNORE INTO shipsite_events(id,name,path,props,occurred_at) SELECT ?,?,?,?,? FROM billing_orders WHERE ref=? AND order_id=?`)
    .bind(name+'_'+key,name,'/pricing/',JSON.stringify({tier:order.tier,provider:'waffo',order_id:digest,amount_usd:amount,site_version_id:env.SHIPSITE_EVENT_VERSION}),now,order.ref,d.orderId);
  const until = Date.parse(d.currentPeriodEnd);
  const cents = d.periodNumber === 1 ? order.cents : plan.price_usd * 100;
  if (event.eventType !== 'subscription.payment_succeeded' || d.paymentStatus !== 'succeeded' ||
      !Number.isInteger(d.periodNumber) || d.periodNumber < 1 || !(until > Date.now()) ||
      !/^\d+(?:\.\d{1,2})?$/.test(d.chargedAmount) || Number(d.chargedAmount) !== cents/100 ||
      Number(d.refundedAmount ?? 0) !== 0 || (d.billingPeriod && ![order.period,order.period+'ly'].includes(d.billingPeriod.toLowerCase()))) return ack();
  await env.DB.batch([
    env.DB.prepare('UPDATE billing_orders SET order_id=? WHERE ref=? AND order_id IS NULL').bind(d.orderId,order.ref),
    env.DB.prepare(`INSERT INTO billing_subscriptions(subscription_id,buyer,tier,paid_until,updated_at)
      SELECT ?,buyer,tier,?,? FROM billing_orders WHERE ref=? AND order_id=?
      ON CONFLICT(subscription_id) DO UPDATE SET paid_until=excluded.paid_until,updated_at=excluded.updated_at
      WHERE excluded.paid_until>paid_until`).bind(id,new Date(until).toISOString(),now,order.ref,d.orderId),
    log('checkout_completed',cents/100),log('purchase',cents/100,id+'_'+d.periodNumber)
  ]);
  return ack();
}

// --- router ---------------------------------------------------------------

export async function handleApiRequest(request, env, ctx) {
  const url = new URL(request.url);
  const route = `${request.method} ${url.pathname}`;
  try {
    switch (true) {
      case route === "GET /api/health":
        return handleHealth();
      case route === "POST /api/_site/events":
        return handleEventPost(request, env);
      case route === "POST /api/_site/contact":
        return handleContactPost(request, env);
      case route === "GET /api/auth/config":
        return json({ sign_in_ready: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) });
      case route === "GET /api/auth/google/start":
        return handleAuthStart(request, env);
      case route === "GET /api/auth/google/callback":
        return handleAuthCallback(request, env);
      case route === "GET /api/auth/me":
        return handleAuthMe(request, env);
      case route === "POST /api/auth/logout":
        return handleAuthLogout(request, env);
      case route === "GET /api/pay/status": return json(billing(env, request, await sessionFromRequest(env, request).catch(() => null)).status);
      case route === "GET /api/pay/plan":
        return handlePayPlan(request, env);
      case route === "POST /api/pdf-import":
        return handlePdfImport(request, env);
      case route === "GET /api/pdf-import/usage":
        return handlePdfImportUsage(request, env);
      case route === "GET /api/pay/portal": {
        const session = await sessionFromRequest(env, request);
        const headers = { "cache-control": "no-store", "referrer-policy": "no-referrer" };
        if (!session?.sub || session.sub === "oauth_state") {
          return new Response(null, { status: 302, headers: {
            ...headers, location: "/api/auth/google/start?next=%2Fapi%2Fpay%2Fportal"
          } });
        }
        try {
          const { portalUrl } = await billing(env).client().auth.createCustomerPortalLink({
            storeId: env.WAFFO_STORE_ID, buyerIdentity: session.sub
          });
          return new Response(null, { status: 302, headers: { ...headers, location: portalUrl } });
        } catch {
          return new Response('Billing is temporarily unavailable. <a href="/api/pay/portal">Try again</a> or <a href="/contact/">contact support</a> for help cancelling.', {
            status: 503, headers: { ...headers, "content-type": "text/html; charset=utf-8" }
          });
        }
      }
      case route === "GET /api/pay/checkout": return handleCheckout(request, env);
      case route === "GET /api/pay/return": {
        const session = await sessionFromRequest(env,request);
        await reconcile(request,env,session,url.searchParams.get('ref')).catch(() => {});
        return paymentRedirect('/pricing/');
      }
      case route === "POST /api/pay/webhook":
        return await handlePayWebhook(request, env);
      default:
        return json({ error: "not_found" }, 404);
    }
  } catch (error) {
    return json({ error: "internal_error", detail: String(error?.message || error).slice(0, 200) }, 500);
  }
}
