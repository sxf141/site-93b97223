// Amtsformular — the design system for E Rechnung Erstellen.
// Cold paper green ground, white form surfaces, deep green ink, one green
// accent, amber reserved for findings. DIN-5008-like calm: one container,
// one type scale, 6px corners, no shadows at rest, BT-numbers as margin
// notes. This string is inlined into every page's head by PageRenderer.

export const recipeStyles = `
:root {
  --background: #F4F6F4;
  --surface: #FFFFFF;
  --surface-alt: #E7EEE9;
  --text: #14261F;
  --muted: #43554D;
  --accent: #0B6B4E;
  --accent-hover: #0D7D5B;
  --accent-active: #095A41;
  --accent-notready: #3F7F68;
  --accent-soft: rgba(11, 107, 78, 0.08);
  --warn: #9A6A1F;
  --warn-text: #7A5217;
  --warn-soft: rgba(154, 106, 31, 0.12);
  --edge: #6B7D74;
  --edge-soft: rgba(20, 38, 31, 0.16);
  --radius: 6px;
  --radius-lg: 10px;
  --heading-font: "Familjen Grotesk", "Segoe UI", sans-serif;
  --body-font: "Instrument Sans", "Segoe UI", sans-serif;
  --fs-display: clamp(1.875rem, 1.3rem + 2.4vw, 2.5rem);
  --fs-title: clamp(1.375rem, 1.15rem + 1vw, 1.75rem);
  --fs-heading: 1.25rem;
  --fs-lead: 1.1875rem;
  --fs-body: 1.0625rem;
  --fs-small: 0.875rem;
  --fs-note: 0.8125rem;
  --sp-1: 4px;
  --sp-2: 8px;
  --sp-3: 12px;
  --sp-4: 16px;
  --sp-5: 24px;
  --sp-6: 32px;
  --sp-7: 48px;
  --sp-8: 72px;
  --header-h: 64px;
}

/* ---------- base ---------- */
html {
  background: var(--background);
  color: var(--text);
  font-family: var(--body-font);
  font-size: 16px;
  line-height: 1.6;
  -webkit-text-size-adjust: 100%;
}
body {
  margin: 0;
  background: var(--background);
  color: var(--text);
  font-size: var(--fs-body);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
body > main { flex: 1 0 auto; }
h1, h2, h3, h4 {
  font-family: var(--heading-font);
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.2;
  margin: 0;
  color: var(--text);
}
h1 { font-size: var(--fs-display); text-wrap: balance; }
h2 { font-size: var(--fs-title); text-wrap: balance; }
h3 { font-size: var(--fs-heading); text-wrap: balance; }
p, li, figcaption, dd { text-wrap: pretty; }
p { margin: 0 0 var(--sp-3); }
a { color: var(--accent); text-decoration-thickness: 1px; text-underline-offset: 2px; }
a:hover { color: var(--accent-hover); }
img { max-width: 100%; display: block; }
code, kbd { font-family: ui-monospace, monospace; font-size: 0.95em; }
::placeholder { color: var(--edge); opacity: 1; }
:focus-visible { outline: 2px solid var(--warn); outline-offset: 2px; border-radius: 2px; }
::selection { background: var(--accent-soft); }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

.sr-only {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
.skip-link {
  position: absolute; left: 16px; top: -48px; z-index: 60;
  background: var(--accent); color: #fff; padding: 10px 16px;
  border-radius: var(--radius); font-size: var(--fs-small); font-weight: 600;
  text-decoration: none; transition: top 120ms ease;
}
.skip-link:focus { top: 12px; color: #fff; }

/* ---------- layout ---------- */
.container {
  max-width: 1200px;
  margin-inline: auto;
  padding-inline: clamp(16px, 4vw, 32px);
  width: 100%;
  box-sizing: border-box;
}
.hero { padding-top: var(--sp-6); }
.hero h1 { max-width: 22ch; }
.lede {
  font-size: var(--fs-lead);
  color: var(--muted);
  max-width: 62ch;
  margin: var(--sp-3) 0 0;
}
.page-head { padding: var(--sp-7) 0 var(--sp-5); }
.page-head h1 { max-width: 26ch; }
.page-grid {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
  gap: var(--sp-6);
  align-items: start;
  padding-bottom: var(--sp-7);
}
.main-col { min-width: 0; }
.aside {
  min-width: 0;
  display: grid;
  gap: var(--sp-5);
  align-content: start;
  position: sticky;
  top: calc(var(--header-h) + 16px);
}
.stack { display: grid; gap: var(--sp-3); }
.stack-lg { display: grid; gap: var(--sp-5); }
.cluster { display: flex; flex-wrap: wrap; gap: var(--sp-3); align-items: center; }
.section { padding: var(--sp-7) 0 0; }
.section-band {
  margin-top: var(--sp-7);
  background: var(--surface-alt);
  padding: var(--sp-7) 0;
}
.section-head { max-width: 62ch; margin-bottom: var(--sp-5); }
.section-head p { color: var(--muted); margin: var(--sp-2) 0 0; }

/* ---------- header ---------- */
.site-header {
  background: var(--background);
  border-bottom: 1px solid var(--edge-soft);
  position: relative;
  z-index: 40;
}
.header-inner {
  height: var(--header-h);
  display: flex;
  align-items: center;
  gap: var(--sp-5);
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--text);
  font-family: var(--heading-font);
  font-weight: 600;
  font-size: 1.0625rem;
  margin-right: var(--sp-3);
}
.brand img { width: 28px; height: 28px; }
.site-nav {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  margin-right: auto;
}
.nav-link {
  text-decoration: none;
  color: var(--text);
  font-size: var(--fs-small);
  font-weight: 500;
  padding: 6px 4px;
  margin-right: 8px;
  border-bottom: 2px solid transparent;
}
.nav-link:hover { color: var(--accent); border-bottom-color: var(--accent-hover); }
.nav-link[aria-current="page"] { color: var(--accent); border-bottom-color: var(--accent); }
.header-actions { display: flex; align-items: center; gap: var(--sp-3); }
.menu-toggle { display: none; }
.page-updated { margin-inline: 0; padding-inline: clamp(16px, 4vw, 32px); }
.mobile-menu { display: none; }

@media (max-width: 820px) {
  .site-nav { display: none; }
  .menu-toggle { display: inline-flex; }
  .mobile-menu {
    display: block;
    border-top: 1px solid var(--edge-soft);
    background: var(--surface);
    padding: var(--sp-4) clamp(16px, 4vw, 32px) var(--sp-5);
  }
  .menu-group-label {
    font-size: var(--fs-note);
    color: var(--muted);
    margin: var(--sp-3) 0 var(--sp-1);
  }
  .mobile-menu a {
    display: block;
    padding: 10px 0;
    text-decoration: none;
    color: var(--text);
    font-weight: 500;
    border-bottom: 1px solid var(--edge-soft);
  }
  .mobile-menu a[aria-current="page"] { color: var(--accent); }
}

/* ---------- buttons ---------- */
.btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 10px 24px;
  border-radius: var(--radius);
  border: 1px solid transparent;
  font-family: var(--body-font);
  font-size: var(--fs-body);
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
}
.btn-primary {
  background: var(--accent);
  color: #ffffff;
  border-color: var(--accent);
}
.btn-primary:hover { background: var(--accent-hover); border-color: var(--accent-hover); color: #fff; }
.btn-primary:active { background: var(--accent-active); border-color: var(--accent-active); color: #fff; }
.btn-primary[aria-disabled="true"] {
  background: var(--accent-notready);
  border-color: var(--accent-notready);
  color: #ffffff;
  cursor: pointer;
}
.btn-primary[aria-disabled="true"]:active { background: var(--accent-notready); }
.btn-outline {
  background: var(--surface);
  color: var(--accent);
  border-color: var(--accent);
}
.btn-outline:hover { background: var(--accent-soft); color: var(--accent-hover); border-color: var(--accent-hover); }
.btn-outline:active { background: rgba(11, 107, 78, 0.14); border-color: var(--accent-active); color: var(--accent-active); }
.btn-sm { min-height: 40px; padding: 7px 16px; font-size: var(--fs-small); }
.btn-block { width: 100%; }
/* The paywall offer: the entry offer leads, one filled primary checkout
   action full width, terms and cancel line under it. */
.offer-block { display: flex; flex-direction: column; gap: var(--sp-2); align-items: stretch; margin-top: var(--sp-3); }
.offer-headline { display: block; font-weight: 600; color: var(--ink); }
.offer-terms { margin: 0; font-size: var(--fs-small); color: var(--muted); }
.quiet-link {
  background: none;
  border: 0;
  padding: 6px 2px;
  min-height: 24px;
  font-family: var(--body-font);
  font-size: var(--fs-small);
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}
.quiet-link:hover { color: var(--accent-hover); }

/* ---------- fields ---------- */
.fld { display: grid; gap: 4px; min-width: 0; }
.fld-label-row { display: flex; align-items: baseline; justify-content: space-between; gap: var(--sp-2); }
.fld-label { font-size: var(--fs-small); font-weight: 600; color: var(--text); }
.bt-note {
  font-size: var(--fs-note);
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.field {
  appearance: none;
  width: 100%;
  box-sizing: border-box;
  min-height: 42px;
  padding: 9px 12px;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--edge);
  border-radius: var(--radius);
  font-family: var(--body-font);
  font-size: var(--fs-body);
  line-height: 1.35;
}
.field:hover { border-color: var(--muted); }
textarea.field { resize: vertical; min-height: 132px; }
select.field {
  background-image: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%23435544' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
  padding-right: 34px;
}
.fld.has-error .field { border-color: var(--warn); }
.fld-err { font-size: var(--fs-note); color: var(--warn-text); margin: 0; }
.fld-hint { font-size: var(--fs-note); color: var(--muted); margin: 0; }
.chk {
  appearance: auto;
  accent-color: var(--accent);
  width: 18px;
  height: 18px;
  margin: 0;
  flex: none;
}
.chk-row { display: flex; gap: 10px; align-items: flex-start; }
.chk-label { font-size: var(--fs-small); color: var(--text); }

/* ---------- tool card ---------- */
.tool-card {
  background: var(--surface);
  border: 1px solid var(--edge-soft);
  border-radius: var(--radius-lg);
  padding: var(--sp-5);
}
.tool-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-3) var(--sp-4);
}
.tool-span2 { grid-column: 1 / -1; }
.tool-section-row {
  grid-column: 1 / -1;
  margin-top: var(--sp-2);
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sp-3);
}
.tool-section-title {
  font-family: var(--heading-font);
  font-size: 1rem;
  font-weight: 600;
  color: var(--text);
}
.tool-actions {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-3);
  margin-top: var(--sp-2);
}
.tool-hint { font-size: var(--fs-note); color: var(--muted); margin: 0; }

/* stage strip: named steps, done ticks, current ring */
.stage-strip {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2) var(--sp-4);
  padding: var(--sp-3) 0 0;
  margin: 0 0 var(--sp-2);
}
.stage {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: var(--fs-small);
  color: var(--muted);
}
.stage-dot {
  width: 10px; height: 10px; border-radius: 50%;
  border: 2px solid var(--edge);
  flex: none;
}
.stage.done { color: var(--text); }
.stage.done .stage-dot { background: var(--accent); border-color: var(--accent); }
.stage.current { color: var(--accent); font-weight: 600; }
.stage.current .stage-dot { border-color: var(--accent); }
.report-bt {
  display: block;
  font-size: var(--fs-note);
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}
.klein-note {
  margin: 0;
  font-size: var(--fs-note);
  color: var(--accent);
}
.quiet-link {
  display: inline-block;
  padding: 8px 0;
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.quiet-link:hover { text-decoration-thickness: 2px; }
select.field {
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%2314261f' stroke-width='1.5'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  padding-right: 28px;
}
textarea.field {
  font: inherit;
  resize: vertical;
  min-height: 120px;
}
.status-strip.is-done { color: var(--accent); }
.status-strip.is-error { color: var(--warn, #b3261e); }

/* result */
.tool-output { grid-column: 1 / -1; min-width: 0; }
.result-in { animation: fade-up 220ms ease-out both; }
@keyframes fade-up {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
.result-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sp-2);
  margin: var(--sp-4) 0 var(--sp-3);
}
.result-title { font-family: var(--heading-font); font-size: 1.125rem; font-weight: 600; }
.facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--sp-2) var(--sp-5);
  margin: 0 0 var(--sp-4);
  background: var(--surface-alt);
  border-radius: var(--radius);
  padding: var(--sp-3) var(--sp-4);
}
.facts dt {
  font-size: var(--fs-note);
  color: var(--muted);
}
.facts dd {
  margin: 0;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  font-size: 1.0625rem;
}
.report { display: grid; gap: 6px; margin: 0 0 var(--sp-4); }
.report-row {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr) auto;
  gap: var(--sp-3);
  align-items: baseline;
  padding: 6px 0;
  animation: fade-up 200ms ease-out both;
  animation-delay: calc(var(--row-i, 0) * 40ms);
}
.report-id {
  font-size: var(--fs-note);
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.report-text { font-size: var(--fs-small); color: var(--text); min-width: 0; }
.report-chip {
  font-size: var(--fs-note);
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 999px;
  white-space: nowrap;
}
.report-row.ok .report-chip { color: var(--accent); background: var(--accent-soft); }
.report-row.fail .report-chip { color: var(--warn-text); background: var(--warn-soft); }
.report-row.hint .report-chip { color: var(--muted); background: var(--surface-alt); }
.downloads { display: flex; flex-wrap: wrap; gap: var(--sp-3); }
.download-item {
  display: grid;
  gap: 4px;
  background: var(--surface-alt);
  border-radius: var(--radius);
  padding: var(--sp-3);
  min-width: 200px;
  flex: 1 1 200px;
}
.dl-name {
  font-size: var(--fs-note);
  color: var(--muted);
  word-break: break-all;
}
.error-card {
  border-left: 2px solid var(--warn);
  background: var(--warn-soft);
  border-radius: var(--radius);
  padding: var(--sp-4);
  margin-top: var(--sp-4);
}
.error-card p { margin: 0 0 var(--sp-2); color: var(--text); font-size: var(--fs-small); }
.error-actions { display: flex; flex-wrap: wrap; gap: var(--sp-2) var(--sp-4); }
.usage-line { font-size: var(--fs-note); color: var(--muted); margin: var(--sp-3) 0 0; }

/* ---------- dropzone ---------- */
.dropzone {
  display: grid;
  gap: var(--sp-2);
  justify-items: center;
  text-align: center;
  padding: var(--sp-6) var(--sp-4);
  border: 1.5px dashed var(--edge);
  border-radius: var(--radius);
  background: var(--surface);
  cursor: pointer;
  transition: border-color 120ms ease, background-color 120ms ease;
}
.dropzone:hover { border-color: var(--accent); }
.dropzone.drag {
  border: 2px solid var(--accent);
  background: var(--accent-soft);
}
.dz-title { font-size: var(--fs-body); font-weight: 600; }
.dz-hint { font-size: var(--fs-note); color: var(--muted); margin: 0; }
.dz-files { display: grid; gap: var(--sp-2); width: 100%; margin-top: var(--sp-2); }
.dz-file {
  display: flex;
  flex-wrap: wrap;
  gap: 4px var(--sp-3);
  align-items: baseline;
  justify-content: space-between;
  background: var(--surface-alt);
  border-radius: var(--radius);
  padding: var(--sp-2) var(--sp-3);
  text-align: left;
}
.dz-name { font-size: var(--fs-small); font-weight: 600; word-break: break-all; }
.dz-meta { font-size: var(--fs-note); color: var(--muted); font-variant-numeric: tabular-nums; }

/* ---------- aside ---------- */
.status-strip {
  background: var(--surface-alt);
  border-radius: var(--radius);
  padding: var(--sp-4);
}
.strip-title {
  font-family: var(--heading-font);
  font-size: 1rem;
  font-weight: 600;
  margin: 0 0 var(--sp-2);
}
.strip-line {
  display: flex;
  gap: 10px;
  align-items: baseline;
  font-size: var(--fs-small);
  color: var(--muted);
  margin: 0 0 var(--sp-2);
}
.strip-line:last-child { margin-bottom: 0; }
.strip-tick { color: var(--accent); font-weight: 700; flex: none; }
.profile-card {
  background: var(--surface);
  border: 1px solid var(--edge-soft);
  border-radius: var(--radius);
  padding: var(--sp-4);
}
.card-title {
  font-family: var(--heading-font);
  font-size: 1.0625rem;
  font-weight: 600;
  margin: 0 0 4px;
}
.card-hint { font-size: var(--fs-note); color: var(--muted); margin: 0 0 var(--sp-3); }
.profile-status { font-size: var(--fs-note); color: var(--accent); margin: var(--sp-2) 0 0; min-height: 1.2em; }
.media-frame {
  margin: 0;
  background: var(--surface);
  border: 1px solid var(--edge-soft);
  border-radius: var(--radius);
  overflow: hidden;
}
.media-frame img { width: 100%; height: auto; }
.caption { font-size: var(--fs-note); color: var(--muted); padding: 10px var(--sp-3); margin: 0; }

/* ---------- content blocks ---------- */
.cards-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--sp-4);
}
.info-card {
  background: var(--surface);
  border-radius: var(--radius);
  padding: var(--sp-4);
}
.info-card-title { font-size: 1.0625rem; font-weight: 600; font-family: var(--heading-font); margin: 0 0 6px; }
.info-card p { margin: 0; font-size: var(--fs-small); color: var(--muted); }
.plain-steps {
  counter-reset: step;
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--sp-3);
  max-width: 72ch;
}
.plain-steps li {
  counter-increment: step;
  padding-left: 44px;
  position: relative;
}
.plain-steps li::before {
  content: counter(step) ".";
  position: absolute;
  left: 0;
  top: 0;
  font-family: var(--heading-font);
  font-weight: 600;
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}
.plain-steps .step-title { font-weight: 600; }
.plain-steps p { margin: 2px 0 0; font-size: var(--fs-small); color: var(--muted); }

/* ---------- prose (legal pages) ---------- */
.prose { max-width: 72ch; }
.prose-wide { max-width: 880px; }
.prose h2 { margin: var(--sp-6) 0 var(--sp-3); font-size: var(--fs-title); }
.prose h3 { margin: var(--sp-5) 0 var(--sp-2); }
.prose ul, .prose ol { padding-left: 24px; margin: 0 0 var(--sp-3); }
.prose li { margin-bottom: 6px; }
.prose li + li { margin-top: 2px; }
.prose .updated { color: var(--muted); font-size: var(--fs-note); margin: 0 0 var(--sp-4); }
.prose address { font-style: normal; margin: 0 0 var(--sp-3); }

/* ---------- pricing ---------- */
.plans-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--sp-4);
  align-items: stretch;
  max-width: 880px;
}
.plan-card {
  background: var(--surface);
  border: 1px solid var(--edge-soft);
  border-radius: var(--radius-lg);
  padding: var(--sp-5);
  display: grid;
  gap: var(--sp-3);
  align-content: start;
}
.plan-featured { border: 2px solid var(--accent); }
.plan-tag {
  justify-self: start;
  font-size: var(--fs-note);
  font-weight: 600;
  color: var(--accent);
  background: var(--accent-soft);
  border-radius: 999px;
  padding: 3px 12px;
}
.plan-name { font-family: var(--heading-font); font-size: var(--fs-title); font-weight: 600; }
.plan-price-line { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 10px; }
.price-big {
  font-family: var(--heading-font);
  font-size: 2.25rem;
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.price-unit { color: var(--muted); font-size: var(--fs-small); }
.price-was { color: var(--muted); text-decoration: line-through; font-size: var(--fs-small); }
.price-note { font-size: var(--fs-note); color: var(--muted); }
.plan-features { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.plan-features li {
  display: flex;
  gap: 10px;
  align-items: baseline;
  font-size: var(--fs-small);
}
.plan-features .plan-tick { color: var(--accent); font-weight: 700; flex: none; }
.plan-footnote { font-size: var(--fs-note); color: var(--muted); }

/* comparison table + FAQ */
.table-wrap { overflow-x: auto; }
.table { width: 100%; border-collapse: collapse; font-size: var(--fs-small); }
.table th, .table td { text-align: left; padding: 10px 16px; vertical-align: top; }
.table thead th {
  font-size: var(--fs-note);
  color: var(--muted);
  font-weight: 600;
  border-bottom: 1px solid var(--edge);
}
.table tbody td { border-bottom: 1px solid var(--edge-soft); }
/* keep short column heads (e.g. "EN 16931-Feld") on one line on phones;
   the two-column BT table has room, wide tables scroll in .table-wrap */
@media (max-width: 820px) {
  .table thead th { white-space: nowrap; padding-inline: 10px; }
  .table th, .table td { padding-inline: 10px; }
}
.table-note { font-size: var(--fs-note); color: var(--muted); margin: var(--sp-2) 0 0; }
.faq-list { display: grid; gap: var(--sp-2); max-width: 880px; }
.faq-item {
  background: var(--surface);
  border-radius: var(--radius);
  padding: 0 var(--sp-4);
}
.faq-q {
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-4);
  cursor: pointer;
  list-style: none;
  font-weight: 600;
  font-size: var(--fs-body);
  padding: 10px 0;
}
.faq-q::-webkit-details-marker { display: none; }
.faq-q::after {
  content: "";
  width: 8px; height: 8px;
  border-right: 2px solid var(--muted);
  border-bottom: 2px solid var(--muted);
  transform: rotate(45deg);
  transition: transform 140ms ease;
  flex: none;
}
.faq-item[open] .faq-q::after { transform: rotate(225deg); }
.faq-a { padding: 0 0 var(--sp-4); color: var(--muted); font-size: var(--fs-small); max-width: 72ch; }
.faq-a p:last-child { margin-bottom: 0; }

/* ---------- footer ---------- */
.site-footer {
  background: var(--surface);
  border-top: 1px solid var(--edge-soft);
  margin-top: var(--sp-8);
  flex: none;
}
.footer-inner { padding-top: var(--sp-6); padding-bottom: var(--sp-6); }
.footer-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--sp-5);
}
.footer-group-label {
  font-family: var(--heading-font);
  font-size: var(--fs-small);
  font-weight: 600;
  margin: 0 0 var(--sp-2);
}
.footer-link {
  display: block;
  padding: 5px 0;
  text-decoration: none;
  color: var(--muted);
  font-size: var(--fs-small);
}
.footer-link:hover { color: var(--accent); }
.footer-note {
  margin: var(--sp-5) 0 0;
  font-size: var(--fs-note);
  color: var(--muted);
  max-width: 72ch;
}
.footer-bottom {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2) var(--sp-4);
  margin-top: var(--sp-4);
  font-size: var(--fs-note);
  color: var(--muted);
}
.footer-bottom a { color: var(--muted); }
.footer-bottom a:hover { color: var(--accent); }

/* Tap targets: every chrome link clears 24px on desktop and mobile */
.site-nav a,
.mobile-menu a,
.site-footer a {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 2px 0;
}

.price-annual { border-top: 1px dashed var(--edge-soft); margin-top: var(--sp-3); padding-top: var(--sp-3); }
.price-big-annual { font-size: 1.4rem; }

.plans-grid.plans-3 { max-width: none; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.plan-name .plan-tag { margin-left: 10px; vertical-align: middle; }

/* ---------- responsive ---------- */
@media (max-width: 980px) {
  .page-grid { grid-template-columns: minmax(0, 1fr); }
  .aside { position: static; }
}
@media (max-width: 720px) {
  .plans-grid, .cards-grid, .plans-grid.plans-3 { grid-template-columns: minmax(0, 1fr); }
  .footer-grid { grid-template-columns: minmax(0, 1fr); gap: var(--sp-4); }
}
@media (max-width: 640px) {
  .tool-grid { grid-template-columns: minmax(0, 1fr); }
  .facts { grid-template-columns: minmax(0, 1fr); }
  .report-row { grid-template-columns: 72px minmax(0, 1fr); }
  .report-chip { grid-column: 2; justify-self: start; }
  .tool-card { padding: var(--sp-4); }
}


/* Home first screen: h1 and lede side by side, the tool full width, the
   quiet photo and notes below it; the generator's form and result share one
   1440x900 screen (form left, result and downloads right). */
.hero-head { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: var(--sp-6); align-items: end; }
.home .hero { padding-top: var(--sp-4); padding-bottom: var(--sp-4); }
.home .hero h1 { max-width: 30ch; }
.home .hero .lede { margin-top: var(--sp-2); }
.home-grid { gap: var(--sp-4); }
.home-grid .generator-card { padding: var(--sp-4); }
.home-grid .fld-label-row { flex-wrap: wrap; row-gap: 2px; }
.home-grid textarea.field { min-height: 64px; }
.home-grid .tool-grid { gap: var(--sp-3) var(--sp-4); align-content: start; }
.home-grid .gen-layout { gap: var(--sp-4); }
.home-grid .gen-result .tool-card, .home-grid .gen-result > * { margin: 0; }
.home-grid { grid-template-columns: minmax(0, 1fr); }
.fld-label-row { min-width: 0; }
.fld-label { min-width: 0; overflow-wrap: anywhere; }
.home-grid .aside { position: static; display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-4); align-items: start; }
.more-tools { display: grid; gap: var(--sp-5); margin-top: var(--sp-6); }
.more-tools-head { display: grid; gap: var(--sp-2); }
.gen-layout { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: var(--sp-4); align-items: start; }
.gen-form { grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: var(--sp-3); }
.gen-result { display: grid; gap: var(--sp-3); min-width: 0; }
.gen-result > .tool-output { margin-top: 0; }
/* Compact the loop so a finished result, its downloads and the form share one 1440x900 screen. */
@media (min-width: 1024px) {
  .home .hero h1 { font-size: clamp(1.9rem, 2.6vw, 2.4rem); max-width: none; line-height: 1.12; }
  .home .hero .lede { font-size: var(--fs-body); margin: 0; max-width: 52ch; }
  .home-grid .generator-card { padding: var(--sp-3) var(--sp-4); }
  .home-grid .generator-card > h2 { font-size: var(--fs-title); margin: 0; }
  .home-grid .tool-grid { gap: var(--sp-2) var(--sp-3); }
  .home-grid .field { min-height: 38px; padding: 6px 10px; }
  .home-grid textarea.field { min-height: 38px; }
  .home-grid .tool-actions { margin-top: 0; }
  .home-grid .tool-actions .btn { min-height: 40px; padding: 8px 18px; }
  .gen-layout { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); }
  .gen-result .tool-output { padding: var(--sp-3) var(--sp-4); }
  .gen-result .facts { padding: var(--sp-2) var(--sp-3); gap: 2px var(--sp-4); margin-bottom: var(--sp-3); }
  .gen-result .facts dd { font-size: 1rem; }
  .gen-result .result-head { margin-bottom: var(--sp-2); }
  .gen-result .report { max-height: 196px; overflow-y: auto; gap: 2px; margin-bottom: var(--sp-3); }
  .gen-result .report-row { padding: 3px 0; }
  .gen-result .download-item { padding: var(--sp-2) var(--sp-3); }
}
.file-native-input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; font-size: 0; }
.dropzone { position: relative; }
.dropzone:has(.file-native-input:focus-visible) { outline: 3px solid var(--accent-hover); outline-offset: 3px; }
.chk:focus-visible { outline: 3px solid var(--accent-hover); outline-offset: 3px; }
.stage.failed { color: var(--accent-hover); font-weight: 600; }
.stage.failed .stage-dot { border-color: var(--accent-hover); background: var(--accent-hover); }
.btn:hover, .btn-primary:hover { filter: brightness(0.92); }
.btn-primary:not(:hover) { box-shadow: none; }
@media (max-width: 1023px) {
  .hero-head { grid-template-columns: minmax(0, 1fr); gap: var(--sp-3); }
  .gen-layout { grid-template-columns: minmax(0, 1fr); }
  .home-grid .aside { grid-template-columns: minmax(0, 1fr); }
}
.gen-form .tool-span2 { grid-column: 1 / -1; }
@media (min-width: 1024px) {
  .gen-form { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .gen-form .tool-span2 { grid-column: span 2; }
  .gen-form .gen-span3 { grid-column: 1 / -1; }
}
@media (max-width: 1023px) {
  .home .hero h1 { max-width: none; }
}
.hero-head h1 { line-height: 1.12; max-width: none; }
.hero-ctas { margin: var(--sp-5) 0 0; justify-content: center; }
.hero-head .lede { font-size: var(--fs-body); line-height: 1.55; margin: 0; align-self: end; }
.gen-form .tool-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-3); margin-top: var(--sp-3); }
.gen-form .tool-actions > * { margin: 0; }
.gen-form .field, .gen-form select.field { height: 44px; }
.gen-form .fld-hint { display: none; }
.hero-ctas { margin: var(--sp-5) 0 0; }
.hero-ctas { margin: var(--sp-5) 0 0; }
@media (max-width: 719px) {
  .gen-form { grid-template-columns: minmax(0, 1fr); }
  .gen-form .fld-label-row { flex-wrap: wrap; gap: 2px var(--sp-2); }
  .gen-form .bt-note { white-space: normal; }
  .gen-form .tool-actions { margin-top: var(--sp-2); }
  .gen-result .facts { grid-template-columns: 1fr 1fr; gap: var(--sp-2) var(--sp-4); }
  .gen-result .facts > div { padding: var(--sp-2) 0; }
}
`.trim();
