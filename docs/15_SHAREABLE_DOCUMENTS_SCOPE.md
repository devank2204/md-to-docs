# Shareable Documents: Product Scope

**Status:** Working scope, 18 December 2026  
**Purpose:** Define a small, testable product around turning Markdown into polished documents people can read, share and reuse.  
**Implementation status:** Planning only. This document does not claim that cloud sharing, accounts or the features below are implemented.

## 1. Product focus

### Audience hypothesis

Start with **developers and technical product managers** who create specifications, proposals, API notes, reports and plans in Markdown, often with AI tools, and then need to hand them to someone who does not want to read raw Markdown.

The recipient is the second user: an engineer, manager, reviewer or stakeholder who needs to read, copy, download or reuse the document.

### The job

> Turn Markdown into a polished, portable document that another person can read and use without adopting another workspace.

Do not position md.to.docs as:
- another general-purpose workspace;
- a replacement for Google Docs;
- a real-time collaborative editor;
- a collection of unrelated developer utilities.

Google Docs, Notion, HackMD, HedgeDoc and GitHub Gist already cover parts of sharing, publishing, Markdown editing, comments or revision history. We should not compete with them feature-for-feature. The hypothesis to test is narrower: **high-fidelity Markdown-to-document conversion plus a frictionless reading, export and reuse handoff**.

This positioning is a hypothesis, not validated market demand. Interview users about their current workaround before treating it as differentiation.

## 2. Level 1: the smallest useful sharing product

### Creator flow

1. Paste, type or import Markdown. Conversion remains usable without an account.
2. Use Save to cloud / Share when the creator wants persistent, cross-device storage.
3. Sign in with Google at that point, not at the homepage or first paste.
4. Save a private cloud document, then explicitly publish a read-only snapshot.
5. Choose link expiry. Default: 30 days; options: 7 or 90 days.
6. Copy the link. The owner can extend expiry or revoke it later.

### Recipient flow

A recipient opening a public link must not need an account.

They can:
- read the rendered document and navigate headings;
- copy the Markdown source;
- copy formatted content where supported;
- download supported formats;
- Remix the document into a separate local draft.

Remix must never edit the creator's source. The recipient only needs an account when they choose to save their copy to cloud storage.

### Share-link rules

- Public links are read-only in Level 1.
- A link points to an immutable published revision. Editing the original does not silently change what the recipient sees.
- The owner may publish a newer revision to the same link or create another link in a later iteration. The initial implementation may keep the published revision fixed until republished.
- Extend expiry without changing the URL; revoke access immediately.
- Show a real expired/revoked page, not a generic 404.
- Public documents are `noindex` by default.
- A public link is accessible to anyone who has it. Do not label it private or password-protected.
- Link expiry is separate from private-document retention. Expiring a link does not delete the owner's cloud document.

### Login boundary

| Action | Login |
|---|---|
| Paste, edit, convert, export locally | No |
| Read, copy or download a public link | No |
| Remix to a local draft | No |
| Save to cloud, publish a managed link | Google sign-in |
| Manage cloud documents, versions, expiry or revocation | Yes |
| Comment or suggest changes | Not in Level 1 |

Google sign-in is for ownership and recovery, not a gate on the core converter.

## 3. Storage: remove the arbitrary five-document ceiling

The five-document starting gate is not a good long-term product restriction. The current code has a five-document initial capacity decision with an explicit "Open anyway" path; that is a known mismatch to resolve, not a reason to silently delete or truncate anyone's existing data.

### Local documents

- Do not impose a fixed five-document product limit.
- Let actual browser storage capacity be the constraint.
- Keep existing local-first behavior.
- Before a destructive recovery/cleanup action, verify the recovery copy was written successfully.
- Never silently evict a document.
- Show a clear storage warning only when the browser reports pressure or a write actually fails.
- Export/recovery must be available before a user chooses to remove content.

Do not migrate storage engines merely because IndexedDB sounds better. Audit the existing persistence, measure quota and write performance, then choose localStorage or IndexedDB based on evidence.

### Cloud documents

- Do not impose an arbitrary five-document count limit.
- Enforce a **total byte quota per account** and a **maximum size per document**. Add a high internal metadata-count safety guard only to prevent automated abuse; do not present it as the normal plan limit.
- Provisional pilot limits to test: 10 MiB total cloud content per account and 1 MiB per document. Recalculate after measuring real document sizes, version growth and the provider's current free-tier limits.
- Historical versions count towards the account's storage quota. Deduplicate identical content by hash where practical.
- Private cloud documents remain until the owner deletes them, closes the account, or a clearly disclosed service-retention policy applies. Do not promise literal forever storage on a free infrastructure plan.
- Public links expire independently. Private source documents do not expire after 30 days.
- Display used storage and explain what counts towards it before the user hits the limit.
- A quota error must preserve the unsaved draft and offer a clear next action.

Free infrastructure is a launch constraint, not a guarantee of permanent free service. Recheck provider pricing and limits before launch and monitor actual usage.

## 4. Magic Paste

**This is a Level 1 differentiator worth testing.** The current editor is a textarea with no specialized paste transformation. The repository already has `packages/renderers/src/tableClipboard.ts`, including HTML-table parsing and Markdown-table serialization. Reuse it before writing a new table converter.

### Detection order

1. If clipboard HTML contains a real table, extract its rows/cells and available alignment.
2. Otherwise inspect plain text for tab-separated or comma-separated rows.
3. Use a robust CSV/TSV parser for quoted delimiters and embedded newlines if current code cannot handle those cases correctly.
4. If the content is ordinary Markdown or free text, paste it unchanged.

### Interaction

For high-confidence tables, convert to a GFM Markdown table and show a small, non-blocking confirmation such as:

> Pasted a 6 × 4 table · Undo · Keep as text

For ambiguous content, never transform silently. Offer "Convert to table" while leaving the original paste intact.

Do not show a modal for an ordinary paste. Preserve the cursor/selection and normal undo behavior. Do not execute formulas, embedded HTML, links or clipboard scripts. Treat pasted cell contents as text.

### First supported cases

- Google Sheets copied ranges;
- Excel copied ranges;
- TSV from spreadsheets or terminals;
- well-formed CSV text;
- HTML tables copied from web pages.

Test actual browser/source combinations. Clipboard formats vary; do not claim universal spreadsheet compatibility until verified.

### Guardrails

- Keep the existing 1 MB input/paste ceiling unless tests justify a change.
- Bound rows, columns and total cells to prevent editor freezes.
- Preserve quoted commas, tabs, line breaks and empty cells.
- Do not infer a header when the source HTML identifies one. For plain TSV/CSV, make the first-row-as-header assumption visible and reversible.
- Large parsing work must not block typing. Lazy-load or move heavy parsing off the main thread only if profiling shows it is needed.

## 5. JSON utilities: narrow the product, keep the work

The product should be for a defined audience, not every audience.

- Remove JSON utilities from the primary product navigation, default onboarding and homepage positioning.
- Keep existing URLs such as `/json-compare` reachable for now. Do not break links or abruptly discard their search traffic.
- Do not expand the JSON tool suite as a separate product direction in this scope.
- Reuse the existing JSON comparison/parser functionality inside Markdown workflows only where it creates a clear user benefit, for example inspecting or comparing JSON code blocks in a document review.
- Keep Text Compare as a separate existing route until its value is reviewed; this scope does not authorize deleting it.
- Revisit the standalone JSON route using traffic, engagement and maintenance cost. Preserve its URL unless a measured decision supports a redirect or retirement.

## 6. Custom share URLs

**Not Level 1.** First ship reliable opaque links such as `/s/<token>`.

Later, offer an optional vanity URL after Google sign-in, for example:

`mdtodocs.com/devank/doc-1`

Rules for that later phase:
- username is unique case-insensitively;
- document slug is unique within that username, not globally;
- reserve route names such as `api`, `s`, `json-compare`, `text-compare`, `privacy`, `about` and `how-to`;
- normalize and validate slugs; reject path traversal and confusing Unicode lookalikes;
- custom URLs are public identifiers, not access secrets;
- keep a stable internal share ID and support the opaque URL as a fallback;
- define what happens to old URLs before allowing username or slug changes.

A custom URL must not be required to share. Do not collect usernames just to read a public document.

## 7. Help and feedback

### Floating help

Add one quiet, accessible Help entry point. It should be easy to find but must not cover the editor, preview, mobile actions or document content. On mobile, it may sit in the existing overflow/help area rather than float above the keyboard.

Start with short, task-focused guides:
- Paste Markdown and spreadsheet content;
- Get a clean Word/Google Docs/PDF handoff;
- Share a document and manage expiry;
- Copy, download and Remix a shared document;
- Find and restore a version.

Open the relevant guide in a small panel or sheet. Do not build a large documentation portal for five basic tasks.

### Feedback to Devank

Include a simple feedback form for the first engineering-team cohort. Suggested copy:

> **Send feedback to Devank**  
> Please keep it constructive. Devank does have a revoke-access button.

The joke is an opt-in early-team voice, not the permanent public brand voice. Keep the request civil; do not add profanity or aggressive moderation gimmicks.

Form rules:
- feedback category: bug, confusing workflow, idea;
- message with a sensible character limit;
- optional email for a reply;
- do not attach the current Markdown or document content automatically;
- explain what metadata is collected;
- submit to a real private endpoint and show success only after the server confirms receipt;
- rate-limit and spam-protect the endpoint;
- restrict feedback retrieval to the owner/admin.

The current `SupportDialog` only copies a feedback draft to the clipboard; it does not submit feedback. Do not present that as a working submission flow.

## 8. Settings and preferences

No separate settings page in Level 1. A settings page is not, by itself, a good reason to force sign-in.

Keep these preferences on the device:
- app appearance;
- editor font size and word wrap;
- source/preview layout and synchronized scrolling;
- last-used export destination;
- reading width and reading position;
- command/keyboard preference;
- reduced-motion preference, while respecting the operating-system setting.

Use the existing local persistence first. Do not write every preference to D1. Sync preferences across devices only after users ask for it and cloud accounts exist.

## 9. Comments, editing and notifications

### Not Level 1

Do not allow recipients to edit the original. Do not add a notification centre before there are events worth notifying about.

### Phase 2: comments

Only build after recipients demonstrate a need for feedback attached to a specific paragraph.

- Google sign-in required to comment.
- Anyone may read a public link.
- Comments are anchored to a specific published revision and text range.
- Owner can reply, resolve and delete.
- A changed document must not silently move a comment to unrelated text.
- Start with in-app unread count and document-linked notification list. Add email only when users request it.
- Rate-limit, report and moderate abusive comments.

### Phase 3: suggested changes

Let a reviewer propose a replacement for a selected passage. The owner accepts or rejects it. Accepting creates a new version. Reuse the existing diff/reconciliation and history capabilities where they fit.

Real-time co-editing is not planned. It adds synchronization, conflict handling and presence complexity and competes directly with mature products.

## 10. Open-source-first implementation rule

Reuse the repository's existing capabilities before adding dependencies:

- `remark` / mdast / GFM and the existing compiler IR;
- `packages/renderers/src/tableClipboard.ts` for HTML table extraction and Markdown serialization;
- existing `diff`, `jsondiffpatch` and CodeMirror comparison code;
- existing renderer, preview and version-history components.

Candidate for Magic Paste, only if tests show a gap: [Papa Parse](https://github.com/mholt/PapaParse), an MIT-licensed CSV/delimited-text parser that supports delimiter detection and quoted fields. Load it only in the paste path; do not add it just because it is popular.

Use browser-native ClipboardEvent data during the user-initiated paste. Never request broad clipboard permission just to make paste work.

If arbitrary HTML is ever rendered, use a maintained sanitizer and follow the [OWASP XSS prevention guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html). Prefer extracting safe table text over accepting arbitrary pasted HTML.

Dependency acceptance checklist:
- fixes a demonstrated user problem;
- license is compatible and recorded;
- maintenance and security posture are checked;
- bundle/runtime cost is measured;
- existing repository code/native browser behavior is insufficient;
- tests cover edge cases before shipping.

Do not copy third-party code without preserving its license and attribution.

## 11. Security and abuse scope

Treat every pasted, uploaded, stored and shared document as untrusted input.

Required before public sharing:
- random high-entropy share tokens; store token hashes, not raw secrets;
- authorization checks on every owner operation;
- expiry and revocation checked on every public read;
- request-body, document-size, row, cell and version-count bounds;
- per-IP and per-account rate limits, plus server-enforced storage quotas;
- abuse protection for login, share creation and feedback submission;
- safe Markdown/HTML rendering, safe link handling and an appropriate Content Security Policy;
- no server-side fetching of arbitrary image or link URLs from user documents in Level 1;
- no private document content or raw share tokens in logs/analytics;
- no public listing or enumeration of private documents;
- account deletion and link revocation behavior documented;
- backup and deletion retention policy defined before launch.

Threats to test:
- XSS in Markdown, raw HTML, links, Mermaid or pasted table cells;
- huge documents, giant tables, malformed CSV and parser CPU exhaustion;
- automated account/share/feedback spam;
- token guessing, enumeration and attempts to extend/revoke someone else's link;
- storage quota exhaustion and repeated version uploads;
- cached public content remaining accessible after revocation;
- feedback/comment spam and abusive submissions;
- path/slug collisions and reserved-route takeover.

Cloudflare Worker rate limiting can help, but its documented limits are approximate and location-scoped. Use it as a front-door defense, not as the only enforcement of account storage or billing quotas. Enforce those quotas in the data layer as well.

## 12. Motion and visual feedback

The proposed pixelated "burn away" effect is **not a loading state**.

- Loading must indicate a real operation and remain understandable.
- A pixel-dissolve may be tested after a successful delete, not before or instead of confirmation.
- Show Undo where the deletion is recoverable.
- Keep the effect short, local to the removed item and optional.
- Respect `prefers-reduced-motion` and the product's existing calm visual identity.
- Prefer CSS or the animation tools already in the repository. Do not add an animation dependency for one effect.
- Do not delay deletion or make an animation imply data was deleted before the server confirms it.

This is polish after the core flows work, not Level 1 scope.

## 13. Phases and gates

### Level 1 — publish and reuse

Build:
- remove the fixed five-document product gate; use actual local storage pressure and byte-based cloud quotas;
- Magic Paste for HTML tables and delimited text;
- Google sign-in at cloud save/share;
- private cloud documents and immutable published snapshots;
- public read-only viewer, copy, download and Remix;
- 7/30/90-day expiry, extend and revoke;
- simple owner document/share management;
- contextual Help guides and a real, protected feedback submission path for the initial team cohort;
- core abuse protections and privacy/deletion controls;
- performance and dark-selection fixes without changing the approved UI identity.

Do not build comments, direct editing, custom usernames, notification centre or pixel-burn animation in Level 1.

### Phase 2 — review

Only after Level 1 usage:
- anchored comments and replies;
- in-app notifications;
- optional vanity URLs;
- synced preferences if requested;
- better shared revision comparison.

### Phase 3 — controlled collaboration

Only after review behavior is observed:
- suggested edits and accept/reject;
- reviewer workflows;
- richer version history and selective sharing permissions.

Real-time co-editing remains a separate decision.

## 14. Validation before expanding

Test with:
- 5 creators from the engineering team;
- 10–15 recipients, including people who have never used md.to.docs;
- representative documents: AI-generated proposal, Markdown with tables/code, and long technical note;
- clipboard sources: Google Sheets, Excel, HTML tables and plain TSV/CSV.

Observe:
- can a creator publish without help?
- can a recipient read, find a section, copy and download without login?
- does Magic Paste correctly recognize a table and preserve cell data?
- does a recipient Remix?
- what do users currently use instead: Google Docs, Notion, HackMD, HedgeDoc, Gist, Slack or something else?
- what failed badly enough that they would switch?
- do they actually need comments or editing?

Do not use "they liked it" as the success metric. Record task completion, errors, time, Remix conversion and repeat use. Set numeric success thresholds before the pilot begins; do not invent them after seeing results.

## 15. Explicit non-goals

- replacing Google Docs, Notion or HackMD;
- general-purpose workspace or project management;
- public comments or editing in Level 1;
- real-time collaboration;
- unlimited storage or a promise of literal forever hosting;
- forced sign-in to read or convert;
- a new public JSON utility suite;
- settings page before cross-device preference sync is needed;
- animation for animation's sake;
- collecting document contents for analytics or AI training.

## References

- [MDN: paste event and clipboard data](https://developer.mozilla.org/en-US/docs/Web/API/Element/paste_event)
- [Papa Parse repository and license](https://github.com/mholt/PapaParse)
- [OWASP: Cross-Site Scripting Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- [Cloudflare: Worker rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
