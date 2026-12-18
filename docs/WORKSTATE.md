## Shareable documents implementation · Task 04 · 2026-12-18

Implemented primary navigation cleanup:
- Removed JSON Compare from `WorkspaceSidebar`.
- Removed JSON Compare from shared `ToolsLinks`, covering the site footer, mobile Tools menu and empty-state logo menu.
- Removed JSON Compare from the Markdown-to-HTML related-tools recommendations.
- Kept Text Compare in the primary navigation because Markdown revision comparison is adjacent to the core workflow.
- Kept `/json-compare/`, its route metadata, and the dedicated Text/JSON switcher on comparison pages unchanged.
- Updated browser assertions to expect JSON Compare absent from the footer and primary sidebar.

Verification: **not run here**. Run the sidebar/navigation and SEO tests together with the existing JSON comparison browser tests. Confirm the standalone JSON route still loads and its workflow remains functional. No route deletion, redirect, or JSON comparison code change.

## Shareable documents implementation · Task 03 · 2026-12-18

Implemented first-case Magic Paste:
- `packages/renderers/src/tableClipboard.ts`: added bounded detection for HTML tables and consistent TSV. HTML is parsed using an inert `DOMParser` document; only extracted cell text is serialized into GFM Markdown.
- `apps/web/src/components/DocumentEditor.tsx` and `MobileWorkspace.tsx`: intercept high-confidence table paste, insert Markdown at the current selection, and show a small "Pasted a R × C table · Undo" confirmation. Ordinary paste continues through the native path.
- `packages/validation/tests/table-clipboard.test.ts`: added TSV/empty-cell, prose, inconsistent-column and oversized-input cases.

Limits and verification:
- Input is capped at 100 KB, 100 rows and 30 columns.
- CSV with quoted delimiters/newlines is intentionally deferred; no parser dependency added.
- Browser tests/build were not run here. HTML clipboard behavior, cursor/selection, native undo, and mobile behavior remain to be verified in the user's batch.
- Custom Undo is provided for converted tables; native undo behavior is not claimed verified.

## Shareable documents implementation · Task 02 · 2026-12-18

Implemented the local document-count gate removal:
- Removed the count guard from `createDocument`.
- Removed the count guard from `duplicateDocument`.
- Removed the `CapacityDecision` import and mounted dialog from `App.tsx`.
- Left persisted `documentCapacity` and legacy pending-capacity actions in the Zustand state shape for backward compatibility. They are no longer used by normal create/duplicate flows; a later cleanup can remove them after migration/usage audit.
- Added `tests/browser/document-capacity.spec.ts` to create seven documents and duplicate an eighth, checking that no capacity dialog appears.

Verification: **not run here**. User requested batching early verification, so Task 01 and Task 02 browser tests/build will be run together by the user. Task 02 is implemented, not verified. No automatic document deletion or truncation was added.

## Shareable documents implementation · Task 01 · 2026-12-18

Implemented the first bounded task on `docs/shareable-document-scope`:
- Added `StorageStatus`, subscribing to the existing `deviceStorageHealth` signal.
- Mounted the warning only while the editor workspace is active.
- When browser persistence fails, the user is told the in-memory draft remains open but may be lost on refresh/close. The message recommends exporting Markdown, freeing browser storage and making a small edit to retry. No documents are evicted.
- A subsequent successful `localStorage.setItem` clears the warning through the existing health signal.
- Added `tests/browser/storage-persistence.spec.ts` covering simulated quota failure, continued editing and successful retry.

Verification status: **not run in this environment**. The focused Playwright test and `pnpm --filter web build` remain required. Task 01 is implemented but not complete until those checks pass. No deployment, merge or Phase 2/3 work performed.

# Current workstate

## SEO & AI Search (GEO) Iteration 2 & UI Sanity · 2026-11-27

Completed Iteration 2 of [SEO_ACTION_PLAN.md](operations/SEO_ACTION_PLAN.md)
while preserving [DESIGN.md](../DESIGN.md) cream/dark/black identity and
protected typography (`HomeIntroduction` `<h1>` kept intact; `SEO-08` deferred):
- `apps/web/src/routes/trustRoutes.ts`, `SiteFooter.tsx`, `App.tsx`,
  `landingStatic.tsx`: added crawlable prerendered `/privacy/` and `/about/`
  pages linked via `<a href>` in `SiteFooter`.
- `apps/web/src/routes/useCaseRoutes.ts` & `landingData.ts`: added programmatic
  AI-workflow landing routes (`/chatgpt-to-word/`, `/claude-to-google-docs/`,
  `/markdown-tables-to-word/`) sharing the existing `renderLanding` shell.
- `apps/web/public/og-image.png` & `scripts/generate-og-image.mjs`: generated
  `1200×630` cream OG image; switched `prerender.ts` to `summary_large_image`.
- `apps/web/index.html` & `scripts/prerender.ts`: switched Google Fonts to
  non-blocking `media="print" onload="this.media='all'"` with `<noscript>`
  fallback and synced `appAppearance` inline script in `cleanBaseTemplate()`.
- `netlify.toml`: added `Content-Security-Policy` header allowing
  `'wasm-unsafe-eval'`, Google Fonts, and `blob:` workers.
- `.github/workflows/seo-check.yml`: added CI + weekly cron SEO gate running
  `build && prerender && verify:seo`.

Verification:
- `corepack pnpm --filter web build && corepack pnpm prerender && corepack pnpm verify:seo`:
  passed for all 15 routes, `sitemap.xml`, `robots.txt`, `llms.txt`, `404.html`,
  and `og-image.png`.
- Playwright UI/Identity & SEO sanity (`tests/browser/seo.spec.ts` +
  `tests/browser/identity.spec.ts` via Edge): **17 passed (18.4s)** — verified
  390px/1440px typography & wordmark, cream/dark controls, Mermaid fonts,
  375/768/1440px layouts, and no-JS readability. Not committed or pushed yet.

## SEO & AI Search (GEO) Iteration 1 · 2026-11-27

Created weighted backlog in [SEO_ACTION_PLAN.md](operations/SEO_ACTION_PLAN.md)
using `claude-seo` category weights (`Content 23`, `Technical 22`, `On-Page 20`,
`Schema 10`, `Performance 10`, `GEO 10`, `Images 5`) and dynamic
`(Weight × Impact) / Effort` scoring.

Shipped Iteration 1 (`SEO-01` through `SEO-05`, `SEO-07`, `SEO-09`):
- `netlify.toml`: forced 301 redirects from `mdtodocs.netlify.app` (HTTP/HTTPS)
  to `https://mdtodocs.com/:splat`, plus `X-Robots-Tag: noindex, nofollow` on
  `deploy-preview` and `branch-deploy` contexts.
- `apps/web/src/routes/landingData.ts` & `LandingPageContent.tsx`: populated
  unique `featureBullets`, `formatMatrix`, `limitations`, and `faqs` across all
  8 landing routes and rendered them visibly alongside contextual internal
  cross-links (preserving `DESIGN.md` typography and cream palette).
- `apps/web/src/routes/metadata.ts`: upgraded JSON-LD to `@graph` with
  `WebApplication` (free `Offer`), `BreadcrumbList`, `Organization`, and `WebSite`.
- `scripts/prerender.ts` & `apps/web/src/landingStatic.tsx`: removed
  `landing-booting` `visibility:hidden` on `#root`, added `<SiteFooter />` to
  prerendered compare routes, added `<lastmod>` to `sitemap.xml`, added AI
  search crawler rules in `robots.txt`, and generated `/llms.txt`.
- `scripts/verify-seo.ts` (`pnpm verify:seo`): automated build-time SEO gate
  verifying all 10 routes, `sitemap.xml`, `robots.txt`, `llms.txt`, and `404.html`.

Verification: `corepack pnpm --filter web build` (`tsc -b && vite build`),
`corepack pnpm prerender` (10 routes), and `corepack pnpm verify:seo` all
passed. `tests/browser/seo.spec.ts` did not run because Playwright's
`webServer` invokes `pnpm` directly, which is not on Windows `PATH` in this
shell. Not committed or pushed yet.

## Linked JSON scrolling and three appearances · 2026-11-17

Owner requested visible scroll sync, absolute Black alongside Cream and the
existing Dark green, and internet research for stronger payload/cURL comparison.
JSON now links scrolling by default using corresponding source fields and the
upstream delta formatter's array-index mapping. It supports both directions,
independent scrolling and relocking without pixel drift. Native CodeMirror
coordinates/measurement are used; programmatic change navigation is kept distinct
from user scroll intent. Invalid inputs use position-based scrolling, disclosed
in the control's tooltip. Original source order/strings remain unchanged.

The shared appearance control now opens Cream / Dark green / Black choices.
Existing palette variants and fonts remain; Black screen surfaces are #000000.
Choice persists independently of document themes; document paper and print colors
are verified unchanged. D013 updates the old two-state control requirement.

Build/TypeScript and ten-route prerender pass. Final focused Chromium run: 49
passed; existing-site typography/mobile/header checks: 7 passed. Unit suites:
20 engine/model + 14 source-location + 7 scroll-correspondence = 41 passed.
Lint exits zero with warnings. Homepage initial static JS is +3,310 gzip bytes
versus main 80632fa (+1,716 versus the prior revision); engines remain deferred.
[Verification/screenshots](qa/comparison-tools.md) and
[research, ranked improvements and cURL proposal](research/payload-comparison-direction.md).
Additional cURL/payload features are recommendations, not shipped capabilities.
No new dependencies. Push verified work automatically to feat/comparison-tools;
no merge/deploy authorized. Earlier unrelated export-suite failures remain.


## JSON comparison stays with its source · 2026-11-17

Owner rejected the Inputs/Changes split for large JSON. That prior workflow is
superseded. Both payloads now remain in editable CodeMirror panes with structural
value/line highlights and gutter signs. Previous/Next, F7 and a changed-path list
navigate both sources; selecting a value moves only its counterpart. Native cursor
positions follow explicit navigation so re-entering the editor edits the visible
change. Mobile keeps Original/Updated tabs and the same selected change. Missing
values are explicit and use parent anchors rather than invented source highlights.

jsondiffpatch remains the only structural engine. Its existing formatter array-key
enumerator supplies old/new indices, and the installed JSON language parser supplies
exact token offsets. No new dependencies, font/sidebar changes, payload persistence
or homemade comparison algorithms. Production build/TypeScript and ten-route
prerender pass; 44 Chromium browser checks and 34 model/source-location tests pass;
lint exits zero with warnings. Includes 91 differences in 300+ lines with reversed
object order, distant navigation, actual edits, undo and exact source copying.
Homepage initial static JS: +1,594 gzip bytes versus main; comparison engines stay
deferred. [Current evidence and limits](qa/comparison-tools.md#in-context-json-correction-after-owner-rejection--2026-11-17).
Standing instruction: push verified changes automatically to feat/comparison-tools;
no merge or deployment authorized. Earlier unrelated export failures remain.


## Comparison UX research revision · 2026-11-17

Owner rejected the comparison workflow and appearance-control alignment. Reviewed
public Diffchecker/JSONDiff/jsondiffpatch demos and official Meld, VS Code, Beyond
Compare and NN/g guidance; [research and decisions](research/comparison-ux.md).
Comparison header now keeps shared appearance/Tools controls together at the right,
with the sidebar control beside the existing wordmark. Guided input actions, live
JSON validity and explicit Inputs → Review changes → Inputs navigation preserve
both editable sources and undo. Text uses native chunk navigation/current position
and shared aligned scrolling; narrow layouts use the existing 1023px breakpoint.
Dark JSON syntax uses CodeMirror’s MIT One Dark highlighting only. Approved fonts,
sidebar tokens and document/export behavior remain unchanged.

Production build/TypeScript and ten-route prerender pass; 40 focused Chromium
browser tests and 20 model/engine tests pass; lint exits zero with warnings.
Homepage initial static JS increases 1,592 gzip bytes versus main 80632fa; engines
remain deferred. [Verification and screenshots](qa/comparison-tools.md). Existing
full-suite export failures remain unresolved; no physical-device/user-research
validation claimed. Local commit only; not pushed, merged or deployed.

## Mobile reading refinement · 2026-11-15

D012: visible Tools/appearance, compact accessible Export, smaller unfocused mobile
title, mobile heading collapse removed and paper padding 12px. Shared CSS-only
shimmer covers deferred tools/preview/diagrams; reduced motion supported. Native
support fields use existing body typography and a complete focus outline. No new
dependency or feedback backend. Official-source hosting/page recommendations and
test scope: [report](qa/mobile-reading-refinement.md). Production build/eight-route prerender
and lint pass (existing warnings only). Final broader run: 49 passed, one new
single-diagram label assertion corrected; all eight focused refinement tests then
pass. Actual Azure/syntax repair and undo: one passed. Typography checks pass.
First repair click is now queued safely across deferred loading; duplicate lower
review CTA removed. No physical-device or deployment claim.


## Quiet workspace correction · 2026-11-15

D011 supersedes the outlined title and duplicate advanced export path. Borderless
flexible navbar name, neutral header hover, CSS reading wink, visible secondary
history/diagram actions, quiet logo menu and seven-action palette are implemented.
Privacy/About/Feedback dialogs use the existing shell. Feedback has an optional
email and copyable local draft; submission awaits a real endpoint. See
[scope and verification](qa/quiet-workspace.md). Production build/prerender pass;
47 broader browser checks passed and the corrected final seven UX checks pass.
Lint succeeds with existing diagram warnings. Changes are authorized for the same
working branch under the standing push instruction.


## Rebase onto main · 2026-11-15

User requested rebasing `ux/direct-handoff-version-review` onto current main
`d30741c`. Resolved conflicts by retaining main's grouped sidebar/Lucide actions
and approved Inter wordmark, adding local logo snow to that wordmark, and combining
both shared-menu APIs. D009 remains the grouped-sidebar decision; the subsequent
workspace decision is D010. Production build, prerender and lint pass. Rebase
validation: 129 passed in the combined run, two obsolete selector failures fixed;
the affected 19-test rerun passes. Details are in the implementation report. Local fixture files
were restored byte-for-byte. Remote update needs `--force-with-lease`; the git rule
requires separate authorization for that history rewrite. No force push performed.


Updated: 2026-11-15. Branch: ux/direct-handoff-version-review.

## Approved workspace implementation

Latest user request supersedes the older Copy/Download and fixed-five composition
below. Single Export, explicit title/check, neutral controls, Material icons,
tabbed history and viewport-safe mobile sheets are implemented under D010.
Global Markdown drops preserve current work and open new internal documents.
Capacity grows only through explicit Open anyway and persists across reloads.
Code/JSON formatting uses real lazy parsers; source remains unchanged. Local
logo snow loads on hover and respects reduced motion/Save-Data.

Production build/eight-route prerender pass. Full Chromium suite: 128 passed;
final affected/identity/SEO suite after touch sizing: 35 passed. Validation:
173 passed; fidelity fixtures: 20 passed. Lint passes with existing warnings.
Initial static JS gzip: 105,153 → 106,572 bytes; new engines remain deferred.
See [report and reproduction](qa/approved-workspace-implementation.md).
Standing user authorization requires pushing verified work to this branch; no
merge/deployment is authorized. Three unrelated dirty DOCX fixtures stay excluded.

Earlier sections below are historical snapshots, superseded where noted.


## Grouped sidebar reference · 2026-11-15

Implemented the owner's selected screenshot on local branch
`ux/grouped-sidebar-reference`, based on main `965c8b9`. The 248px rail-free
sidebar and shared Inter wordmark are authorized by D009; other typography,
source/preview, exports and current mobile shell remain unchanged. Existing tools
are linked through the existing route handler, preserving the active draft.

Recursive production build, eight-route prerender, lint and static crawlable-link
checks passed. Live browser checks covered rename/cancel, switching, navigation,
history, five-slot cancellation, collapse, light/dark and responsive 390/320px
iframe layouts. Automated browser scenarios were added but could not execute
because the configured preview server could not start in this environment.
See [actual evidence and limits](qa/grouped-sidebar-reference.md).

Root AGENTS.md requires an explicit current-prompt push request. Local changes
only; no push, merge or deployment. Prior workstate below is historical.

Updated: 2026-11-14. Branch: ux/direct-handoff-version-review.

## Screenshot-driven corrections

The user's review rejected the prior visual acceptance. Fixed command/keyboard
exports entering legacy delivery, copy hover contrast, clipped/boxed header title,
Mermaid menu focus scrolling and viewport placement, and history control hierarchy.
See [correction evidence](qa/ux-corrections.md). Prior passing test counts did not
establish satisfactory visual quality. No push or deployment in this correction.

## Current UX implementation

The attached user UX brief is implemented on top of Iteration 02 (`fb62415`).
See [scope, verification and SEO handoff](qa/direct-handoff-and-history.md).
Normal header actions are direct formatted copy and Download; advanced delivery
remains available. Shared controls, initial system appearance with one-click toggle,
explicit rename, contextual diagram review and the editorial footer preserve the
existing identity and all eight SEO routes.

Version history uses deferred jsdiff. Verified local recovery writes precede
restore/capacity replacement; quota failure leaves source and documents unchanged.
The actual six-document silent rotation was replaced with the explicitly requested
five-document choice; legacy six-document workspaces are not truncated. See D008.

Production build/eight-route prerender, lint (existing warnings only), 167 validation
tests and 20 fidelity fixtures pass. Full Chromium suite: 106 passed; final
navigation/identity/UX rerun: 33 passed. Source commit `9de3844`.

This task is local only; no push or deployment. Iteration 02 was previously pushed
to `Seo-fixes` at `fb62415`. The next SEO work is Iteration 03 destination-app
fidelity evidence, not additional page generation; it is not implemented here.

## Latest completed iteration

Iteration 02 performance work is complete locally, based on pushed Iteration 01
commit `04a0e75` on `Seo-fixes`. See [report and reproduction commands](qa/seo-iteration-02.md)
and [machine-readable measurements](qa/seo-iteration-02-results.json).

- Deferred studio, preview, diagram engines, exports and optional dialogs; retained
  shared landing UI, all eight SEO routes and existing document ownership.
- Protected early typing/paste/import, restored documents and mobile layout during
  streaming startup. Same fonts and palette; Material Symbols transport subset.
- Three-sample cold mobile homepage medians: initial JS 1,350.3 → 104.1 kB,
  LCP 14.312 → 0.964s, CLS 0.05685 → 0.00144. Local synthetic data only.
- First preview after paste costs 2.623s versus 0.445s; first DOCX preparation
  costs 1.620s versus 0.437s because those capabilities now load on demand.
- Production build/eight-route prerender passed; 90 browser scenarios, 167 validation
  tests and 20 fidelity fixtures passed. Existing lint warnings remain.
- Source commits: `33625e2`, `7c8a58c`, `3cd4e32`; tests/evidence committed separately.
  No Iteration 02 push, merge or deployment. Three pre-existing dirty DOCX fixtures
  remain excluded. Receiving-app, real-device and production measurements pending.

The sections below retain the preceding implementation history.

## Current implementation

The latest user request authorizes starting the ambitious UX implementation.
See [implementation and evidence](designs/studio-implementation.md) for concrete
behavior, reproduction commands and remaining scope.

- Shared current-source preparation/delivery on desktop and mobile, including
  command and reading-view entry points, cancellation and recoverable failures.
- Isolated PDF print snapshot with resource readiness and explicit print gesture.
- Optional Cream/Dark/System app appearance, independent of document styling.
- Source-linked formatting review, object markers, outline, proposed rescue
  changes, backups and guarded undo; exact duplicate/nested source selection.
- Independent abortable image requests prevent preview cancellation from
  canceling another export. Desktop check status is source-revision-bound.
- Cream palette and existing typography are protected. Home and desktop control
  typography have browser assertions; appearance does not invalidate artifacts.

## Executed verification

Final full build/prerender passed. All 35 Chromium browser scenarios passed;
149 validation tests across 28 files passed; all 20 fidelity fixtures passed.
Lint passed with pre-existing diagram/canvas warnings; no new warnings. Actual
cream/dark captures and control-bound measurements cover 390, 1024 and 1440px.
No page overflow or offscreen header controls were observed in those captures.
The broader browser layout scenarios cover 320, 360, 390, 430, 768, 1024 and 1440px.

New cancellation regression failed against the old shared abortable image cache
and passed after the fix. Earlier development failures were corrected (test
selectors, prerender build order, source-range return typing); they were not counted
as passing runs. Visual review caught an inherited desktop button font and restored
the existing 11px JetBrains Mono control role before the final typography check.

## Constraints and remaining evidence

DESIGN.md and the decision register remain authoritative. No future typography
change without explicit user instruction. Universal transformed-node mapping, handoff kits and large-document performance
research remain outside this completed foundation. Kits still require evidence
of repeated multi-format work.

Physical iPhone/Android, receiving-app paste and native print/save checks remain
pending. WebKit could not launch because Linux libraries were missing; Chromium
emulation is not Safari evidence. Automated print inspection/stubbing does not
prove a PDF was saved. No production or usability-study outcome is claimed.

## Git / continuity

50478c0 is the last verified pushed v3 revision (implementation and prior planning/
identity commits included). The current domain investigation has not been pushed.

## Active incident: office access to the custom domain

2026-11-07: investigated mdtodocs.com versus mdtodocs.netlify.app. Public DNS,
Netlify domain association, HTTP redirects and independent origin TLS passed;
SSL Labs rated apex A+ with trusted normal SNI certificate paths. Domain/category
filtering, office DNS and TLS inspection remain hypotheses pending the affected
browser's exact error. No production records, certificates or application config
were changed. No company IT or vendor message was sent.

See [investigation and repair decision](operations/domain-access-investigation.md)
and [public evidence snapshot](operations/domain-access-evidence.json). The incident
is not resolved until an affected company user can load and use the site. The next
necessary input is the office browser error/block category; local read-only DNS/
HTTP comparison commands and an unsent IT draft are in the investigation document.

## Mermaid repair and image actions — 2026-11-07

The user paused the office DNS incident and requested Mermaid compatibility
repair, copy-image and working diagram options. Implemented a local renderer-
validated review/apply/batch/undo assistant; exact source ranges and stale guards
protect document edits. Azure import normalization and conservative flowchart
repairs preserve valid syntax. Shared strict rendering/image actions cover
inline preview, Canvas and both utility routes. Existing typography and cream
palette remain protected.

See [implementation, research and test-gap report](qa/mermaid-repair-and-actions.md).
No new AI provider or dependency. No production DNS change. No push authorized
in this prompt; completion is local to v3 until a subsequent explicit push.

Final source commit `901403e`: build/prerender and lint passed (existing warnings),
49 Chromium browser scenarios, 166 validation tests and 20 fidelity fixtures passed.
Pinned gstack manual review found two additional layout defects; native regressions
verify their fixes. Its formal manual pass remains inconclusive after two client
timeouts; see the report for evidence and physical-device/paste limitations.

## Document actions and compact mobile layout — 2026-11-08

The user's feedback work was restarted on their newly pushed `d534754` (including
`901403e` Mermaid repair/image improvements). Local changes were rebased and
conflicts resolved around the updated diagram implementation; no repair, renderer
or shared image-action code was replaced with the older version.

Implemented one Export entry with a desktop anchored panel/mobile sheet, secondary
exact-source Markdown download, import after New document, recoverable Clear all,
a 52px mobile document header, reduced preview/heading/diagram spacing and no
persistent mobile export footer. Page layout is under Document options. Diagram
options now use the existing native sheet on mobile and preserve the current
portalled popup on desktop. Narrow desktop editor/table toolbars wrap whole
controls so Import/Clear all remain reachable. Existing cream and typography
assertions are preserved.

See [implementation and bounded evaluation](qa/document-actions-and-mobile-layout.md).
Build and prerender passed. All 166 validation tests across 29 files passed on
the integrated implementation. Lint passed with existing warnings. All 59 Chromium browser scenarios passed
(1.4m), including the new narrow-editor bounds regression and all latest Mermaid
image/repair scenarios. No physical-device, Safari,
receiving-app or production deployment claim. No push was requested or performed.


## Desktop synchronized scroll — 2026-11-08

The user requested two-way desktop Markdown/Preview scrolling. Implemented
source-block position mapping with measured textarea soft wrapping, exact scroll
endpoints and a default-on Sync scroll toggle. Cached geometry refreshes after
content, fonts, dimensions, asynchronous diagrams/images, collapsed sections and
zoom transitions. Feedback events are suppressed; mobile/reading view are scoped
out. Markdown, fonts/palette and exports remain unchanged; Preview stays read-only.

See [implementation and evidence](qa/synchronized-scroll.md). Production build/
prerender and lint passed (existing warnings only). All 65 Chromium browser
scenarios passed in 1.5m, including six new sync-scroll checks. No push requested
for this task.

## SEO Iteration 01 — 2026-11-08

Implemented shared static/client landing components, stable route metadata,
trailing-slash canonical/sitemap/link conventions, destination-specific native
introductions and compact guidance, preserved saved destination on reload, and
Netlify 404 fallback. Home identity and converter engines preserved. Added static
and Chromium initialization/navigation/no-JavaScript/width checks. See
[implementation and evidence](qa/seo-iteration-01.md). Local only; no push or
deployment. Production Netlify status and real receiving-app checks remain pending.

## Comparison tools · 2026-11-17

Local branch `feat/comparison-tools` from main `80632fa` adds standalone text/JSON
comparison routes using CodeMirror Merge and jsondiffpatch, with existing jsdiff
patch exports. Payloads remain in module memory; no document persistence or URL
handoff. Metadata/prerender/sitemap and Compare navigation are added without new
export destinations. See [implementation and actual verification](qa/comparison-tools.md)
for limits, licenses, commands and desktop/mobile screenshots. Exact CRLF
comparison uses the documented lineSeparator facet; undo history resets across
route changes. The wider regression failures remain untriaged, so this is not
certified as fully satisfying the production-ready brief. No push, merge or deployment.

## Comparison typography correction · 2026-11-17

User rejected page-by-page typography/UX drift. Comparison pages now render the
existing HomeIntroduction component (including the server-rendered introduction),
use shared Button controls and established body/code roles, and remove custom
button geometry/colors. CodeMirror's scroller explicitly inherits JetBrains Mono;
its default monospace declaration otherwise bypassed the editor's font. Homepage,
wordmark and sidebar typography remain unchanged. New cross-page browser checks
compare computed heading/description styles to the incumbent homepage and verify
control/source fonts at 390px and 1440px. Validation results recorded in the
comparison implementation report. Local only; no push or deployment.

## Comparison workspace correction after owner rejection · 2026-11-17

The owner rejected the screenshot's form-like layout. Reworked only the compare
workspace: grouped source headers with per-side import/format/copy, hidden native
file fields, CodeMirror JSON inputs with standard language support, and a clear
structural change table with old/new value columns, navigation and parent context.
Supporting guidance is collapsed. Existing fonts, shared controls and 248px sidebar
remain authoritative. Text keeps its single MergeView working surface. JSON still
uses jsondiffpatch; no new comparison algorithm or persistence.

Production build/TypeScript/ten-route prerender pass. 28 focused browser checks
pass (including SEO and unchanged cross-page font assertions); 20 engine/adapter
unit tests pass; lint exits 0 with warnings. Tested the date-filter removal from
owner feedback at 1366×768: the complete first change is visible without scrolling.
Mobile source tabs, formatting/copy and actual file-drop events are exercised.
Screenshots and detail: [report](qa/comparison-tools.md). Earlier wide-suite export
failures are not resolved or claimed passing. Revision kept local for review;
no push, merge or deployment under this feedback turn.
