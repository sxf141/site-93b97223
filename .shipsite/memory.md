# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-11-29 · Tool acceptance samples must be replayed straight from .shipsite/plan/tool-specs.json (decode file contentBase64 in a script) — never from a hand-copied transcription. — why: Turn 4 lost a round: minimal-ubl was hand-decoded as <CB>RE-100</CB> but the real file is <CB:>RE-100</CB:>, so a passing hand test hid the real failure (loose-scrape name "CB:" → empty → NotAnEInvoiceError). (from run_32fe4a26-b7c)

## Product decisions
- 2026-12-01 · The site's contact mailbox is hello@einvoicecheck.com (Email Routing forwards to sxf141@gmail.com; destination already verified). It is the one address shown on the contact page, footer, impressum, privacy, refund-policy — why: The owner's brief fixed this address and go-live behavior; every later copy or schema edit must keep all five places consistent with the same mailbox. (from run_6b9025f5-d77)
- 2026-11-29 · Maker chose build_backend: The build passes the backend sandbox gate and deploys: backend-manifest.json must carry the field the deploy reads ("backendMode") set to "WORKER_REQUIRED" (not — why: The build failed at the deploy gate, not on product work: the engineer's backend-manifest.json wrote the deploy mode under a key the platform does not read. The approved backend contract (backend-contract.md line 15) already decides the cor (from run_32fe4a26-b7c)

## Open issues
- 2026-12-01 · Zone-level Cloudflare bot settings could not be made: GET bot_management and the http_request_firewall_custom entrypoint ruleset both answer 403 with the owner's API grant (no Bot Management/WAF write). Left unchanged pe — why: Next run must not retry the API or think the zone was left misconfigured by accident: only the owner's account can set these on Cloudflare's dashboard (launch checklist links the page); the site's own robots.txt/llms.txt are already crawler-clean. (from run_6b9025f5-d77)
- 2026-11-29 · QA probe fails with a 30s navigation timeout before any check runs (6+ attempts 2026-11-29 across two site versions). After the external-font fix the current preview serves HTTP 200 fast with zero external requests, so t — why: Keeps repairs from looping on the site for a platform-side browser fault, and reminds that the formal ops report must wait for an owner turn. (from dijiang:turn_0daefc94153d432d821e)
- 2026-11-29 · 本站首屏 render_draft 长期被 site_browser_busy:no_free_browser 挡住（设计阶段累计 10 次、竞品拆解约 25 次全败）。 — why: 站长 Cloudflare 浏览器池全天饱和，平台性故障；草稿 15604 字符已保留，repair/build 阶段以空 edits 重发 render_draft("/") 即可出图。 (from run_e340956c-60f-design)

## Lessons
- 2026-12-01 · A first wrangler deploy to a Worker serves 404 from the asset layer for the first seconds (asset upload still propagating) — curl probes straight after can show false 404s for every page. — why: This run lost a debug round on it: same deploy answered 200 seconds later, deploy #2 said "No updated asset files to upload". Re-probe before diagnosing. (from run_6b9025f5-d77)
- 2026-11-29 · Platform tool-sample probe contract: a tool's primary button must carry data-jtbd-action (unless it sits in .capability-actions as button.primary or button[type=submit]), and the panel's data-state must end at exactly "s — why: Generator/Validator buttons matched no selector alternative and data-state="done" wasn't terminal: all 4 samples reported "observed idle". Fixed with data-jtbd-action + done→success mapping in GeneratorTool/ValidatorTool (PdfImportTool/ProfileCard keep "done"  (from run_32fe4a26-b7c)
- 2026-11-29 · components 控件规范必须写进 check_design 的文档正文（含 primary button/secondary/disabled/upload area 等英文关键词），顶层 components JSON 字段无效。 — why: 第 1 轮发现检测器只扫 prose 正文，不扫契约 JSON；改正文时丢掉该节会导致检查回退。 (from run_e340956c-60f-design)
